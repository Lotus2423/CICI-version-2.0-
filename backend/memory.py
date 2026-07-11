import os
import json
from typing import Dict, Any, List

class MemoryManager:
    def __init__(self, storage_path: str = "backend/memory_db.json"):
        self.storage_path = storage_path
        self.memory = self._load_memory()

    def _load_memory(self) -> Dict[str, Any]:
        default_mem = {
            "user_profile": {
                "name": "Lotus",
                "role": "Boss",
                "preferences": {}
            },
            "recent_conversations": []
        }
        if os.path.exists(self.storage_path):
            try:
                with open(self.storage_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        return default_mem

    def save_memory(self) -> bool:
        try:
            with open(self.storage_path, "w", encoding="utf-8") as f:
                json.dump(self.memory, f, indent=2)
            return True
        except Exception:
            return False

    def add_conversation(self, role: str, text: str):
        self.memory["recent_conversations"].append({"role": role, "text": text})
        # Keep last 50 entries
        self.memory["recent_conversations"] = self.memory["recent_conversations"][-50:]
        self.save_memory()

    def get_user_name(self) -> str:
        return self.memory.get("user_profile", {}).get("name", "Lotus")
