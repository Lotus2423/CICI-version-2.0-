from __future__ import annotations

import aiosqlite
import json
import logging
from pathlib import Path
from typing import Any

logger = logging.getLogger("cici.memory.sqlite")


class SQLiteStore:
    """SQLite store for relational facts, conversations, skills."""

    def __init__(self, db_path: str = "backend/cici_memory.db"):
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._conn = None

    async def connect(self):
        self._conn = await aiosqlite.connect(self.db_path)
        self._conn.row_factory = aiosqlite.Row
        await self._init_schema()

    async def _init_schema(self):
        schema = """
        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            timestamp REAL NOT NULL,
            metadata TEXT
        );
        CREATE TABLE IF NOT EXISTS facts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT UNIQUE NOT NULL,
            value TEXT NOT NULL,
            category TEXT,
            confidence REAL DEFAULT 1.0,
            updated_at REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS preferences (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT UNIQUE NOT NULL,
            value TEXT NOT NULL,
            updated_at REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS skills (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            trigger TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            steps TEXT NOT NULL,
            created_at REAL NOT NULL,
            use_count INTEGER DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS automations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            description TEXT,
            steps TEXT NOT NULL,
            created_at REAL NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_conversations_timestamp ON conversations(timestamp);
        CREATE INDEX IF NOT EXISTS idx_facts_category ON facts(category);
        """
        await self._conn.executescript(schema)
        await self._conn.commit()

    async def add_conversation(self, role: str, content: str, metadata: dict = None):
        import time
        await self._conn.execute(
            "INSERT INTO conversations (role, content, timestamp, metadata) VALUES (?, ?, ?, ?)",
            (role, content, time.time(), json.dumps(metadata or {})),
        )
        await self._conn.commit()

    async def get_conversations(self, limit: int = 50) -> list[dict]:
        cursor = await self._conn.execute(
            "SELECT role, content, timestamp, metadata FROM conversations ORDER BY timestamp DESC LIMIT ?",
            (limit,),
        )
        rows = await cursor.fetchall()
        return [
            {
                "role": row["role"],
                "content": row["content"],
                "timestamp": row["timestamp"],
                "metadata": json.loads(row["metadata"]) if row["metadata"] else {},
            }
            for row in reversed(rows)
        ]

    async def set_fact(self, key: str, value: str, category: str = "general", confidence: float = 1.0):
        import time
        await self._conn.execute(
            """INSERT INTO facts (key, value, category, confidence, updated_at)
               VALUES (?, ?, ?, ?, ?)
               ON CONFLICT(key) DO UPDATE SET value=?, category=?, confidence=?, updated_at=?""",
            (key, value, category, confidence, time.time(), value, category, confidence, time.time()),
        )
        await self._conn.commit()

    async def get_fact(self, key: str) -> str | None:
        cursor = await self._conn.execute("SELECT value FROM facts WHERE key = ?", (key,))
        row = await cursor.fetchone()
        return row["value"] if row else None

    async def search_facts(self, query: str, limit: int = 10) -> list[dict]:
        cursor = await self._conn.execute(
            "SELECT key, value, category, confidence FROM facts WHERE key LIKE ? OR value LIKE ? LIMIT ?",
            (f"%{query}%", f"%{query}%", limit),
        )
        rows = await cursor.fetchall()
        return [dict(row) for row in rows]

    async def set_preference(self, key: str, value: str):
        import time
        await self._conn.execute(
            """INSERT INTO preferences (key, value, updated_at) VALUES (?, ?, ?)
               ON CONFLICT(key) DO UPDATE SET value=?, updated_at=?""",
            (key, value, time.time(), value, time.time()),
        )
        await self._conn.commit()

    async def get_preference(self, key: str, default: str = "") -> str:
        cursor = await self._conn.execute("SELECT value FROM preferences WHERE key = ?", (key,))
        row = await cursor.fetchone()
        return row["value"] if row else default

    async def save_skill(self, trigger: str, name: str, steps: list):
        import time
        await self._conn.execute(
            """INSERT INTO skills (trigger, name, steps, created_at) VALUES (?, ?, ?, ?)
               ON CONFLICT(trigger) DO UPDATE SET name=?, steps=?, use_count=use_count+1""",
            (trigger, name, json.dumps(steps), time.time(), name, json.dumps(steps)),
        )
        await self._conn.commit()

    async def get_skill(self, trigger: str) -> dict | None:
        cursor = await self._conn.execute("SELECT * FROM skills WHERE trigger = ?", (trigger,))
        row = await cursor.fetchone()
        if row:
            return {
                "trigger": row["trigger"],
                "name": row["name"],
                "steps": json.loads(row["steps"]),
                "created_at": row["created_at"],
                "use_count": row["use_count"],
            }
        return None

    async def list_skills(self) -> list[dict]:
        cursor = await self._conn.execute("SELECT trigger, name, created_at, use_count FROM skills")
        rows = await cursor.fetchall()
        return [dict(row) for row in rows]

    async def close(self):
        if self._conn:
            await self._conn.close()