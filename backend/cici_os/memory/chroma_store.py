from __future__ import annotations

import json
import logging
import os
from typing import Any

logger = logging.getLogger("cici.memory.chroma")


class ChromaStore:
    """Vector store for semantic memory using ChromaDB."""

    def __init__(
        self,
        persist_directory: str = "backend/chroma_db",
        collection_name: str = "cici_memory",
        embedding_model: str = "all-MiniLM-L6-v2",
    ):
        self.persist_directory = persist_directory
        self.collection_name = collection_name
        self.embedding_model_name = embedding_model
        self._client = None
        self._collection = None
        self._embedding_fn = None
        self._initialized = False

    async def initialize(self):
        """Lazy initialization of ChromaDB and embedding model."""
        if self._initialized:
            return

        try:
            import chromadb
            from chromadb.utils import embedding_functions

            os.makedirs(self.persist_directory, exist_ok=True)

            self._client = chromadb.PersistentClient(path=self.persist_directory)
            self._embedding_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
                model_name=self.embedding_model_name
            )

            self._collection = self._client.get_or_create_collection(
                name=self.collection_name,
                embedding_function=self._embedding_fn,
                metadata={"hnsw:space": "cosine"},
            )
            self._initialized = True
            logger.info("ChromaDB initialized at %s", self.persist_directory)
        except Exception as e:
            logger.exception("Failed to initialize ChromaDB: %s", e)
            self._initialized = False

    async def add_memory(
        self,
        text: str,
        metadata: dict[str, Any] = None,
        memory_id: str = None,
    ) -> str:
        """Add a memory entry to vector store."""
        if not self._initialized:
            await self.initialize()
        if not self._collection:
            return ""

        import uuid
        mem_id = memory_id or str(uuid.uuid4())

        self._collection.add(
            documents=[text],
            metadatas=[metadata or {}],
            ids=[mem_id],
        )
        return mem_id

    async def search(
        self,
        query: str,
        n_results: int = 5,
        filter_metadata: dict = None,
    ) -> list[dict]:
        """Search for similar memories."""
        if not self._initialized:
            await self.initialize()
        if not self._collection:
            return []

        try:
            results = self._collection.query(
                query_texts=[query],
                n_results=n_results,
                where=filter_metadata,
            )
            return [
                {
                    "id": results["ids"][0][i],
                    "text": results["documents"][0][i],
                    "metadata": results["metadatas"][0][i],
                    "distance": results["distances"][0][i],
                }
                for i in range(len(results["ids"][0]))
            ]
        except Exception as e:
            logger.exception("ChromaDB search failed: %s", e)
            return []

    async def delete(self, memory_id: str):
        """Delete a memory by ID."""
        if not self._initialized:
            await self.initialize()
        if self._collection:
            self._collection.delete(ids=[memory_id])

    async def get_count(self) -> int:
        """Get total memory count."""
        if not self._initialized:
            await self.initialize()
        if self._collection:
            return self._collection.count()
        return 0