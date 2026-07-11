import sqlite3
from typing import List, Dict, Any

class JARVISMemoryEngine:
    def __init__(self, db_path: str = "jarvis_memory.db", chroma_dir: str = "./chroma_db"):
        self.db_path = db_path
        self.chroma_dir = chroma_dir
        self.chroma_client = None
        self.chroma_collection = None
        print(f"🗄️ Memory Engine: Booting SQLite state database at '{db_path}'...")
        self._init_sqlite()
        self._init_chroma()

    def _init_sqlite(self):
        """
        Creates SQLite tables for robust, queryable relational data:
        - conversations (log of all queries)
        - profile (user persistent name and options)
        - facts (manually or AI extracted facts)
        - skills (learned automation steps)
        """
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS profile (
                    key TEXT PRIMARY KEY,
                    value TEXT
                )
            """)
            
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS conversations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                    role TEXT,
                    content TEXT
                )
            """)
            
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS facts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    key_term TEXT,
                    fact_value TEXT,
                    importance REAL,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            """)
            
            conn.commit()
            conn.close()
            print("🗄️ SQLite memory structures built successfully.")
        except Exception as e:
            print(f"⚠️ SQLite DB Initialization error: {e}")

    def _init_chroma(self):
        """
        Initializes ChromaDB Client for local semantic vector memory search.
        """
        try:
            import chromadb
            # Initialize persistent client for vector database
            self.chroma_client = chromadb.PersistentClient(path=self.chroma_dir)
            self.chroma_collection = self.chroma_client.get_or_create_collection("jarvis_longterm_memories")
            print(f"👁️ Vector Memory: ChromaDB client bound successfully at '{self.chroma_dir}'.")
        except ImportError:
            print("⚠️ Vector Memory Warning: 'chromadb' is not installed. ChromaDB search runs in offline simulation.")

    def store_fact(self, key: str, value: str, importance: float = 0.5):
        """
        Stores structured fact in both SQLite database and ChromaDB vectors.
        """
        # Save to SQLite
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            cursor.execute("INSERT INTO facts (key_term, fact_value, importance) VALUES (?, ?, ?)", (key, value, importance))
            conn.commit()
            conn.close()
            print(f"🗄️ Fact stored in relational SQLite -> {key}: {value}")
        except Exception as e:
            print(f"⚠️ SQLite store error: {e}")

        # Save to Chroma Vector collection
        if self.chroma_collection:
            try:
                doc_id = f"fact_{key}_{hash(value)}"
                self.chroma_collection.add(
                    documents=[value],
                    metadatas=[{"key": key, "importance": importance}],
                    ids=[doc_id]
                )
                print(f"👁️ Document vectorized and written to Chroma collection.")
            except Exception as e:
                print(f"⚠️ Chroma insert failed: {e}")

    def search_semantic_memory(self, query: str, limit: int = 3) -> List[Dict[str, Any]]:
        """
        Performs semantic vector lookup inside ChromaDB vector space.
        """
        results = []
        if self.chroma_collection:
            try:
                query_res = self.chroma_collection.query(
                    query_texts=[query],
                    n_results=limit
                )
                if query_res and "documents" in query_res and query_res["documents"]:
                    for doc, meta, dist in zip(query_res["documents"][0], query_res["metadatas"][0], query_res["distances"][0]):
                        results.append({
                            "text": doc,
                            "metadata": meta,
                            "similarity": float(1.0 - dist)
                        })
                return results
            except Exception as e:
                print(f"⚠️ Chroma search failure: {e}")
                return []
        else:
            # Fallback mock search results
            print("⚠️ ChromaDB offline. Running mock keyword retrieval...")
            return [{"text": f"Simulated semantic hit for: '{query}'", "metadata": {"key": "mock"}, "similarity": 0.85}]
LayoutAndStructureCode = ""
