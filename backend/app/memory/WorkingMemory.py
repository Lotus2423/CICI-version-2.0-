from typing import Dict, Any, List

class WorkingMemory:
    def __init__(self):
        self.current_task = None
        self.conversation_buffer: List[Dict[str, str]] = []
        self.active_mood = "happy"
        self.variables: Dict[str, Any] = {}
        print("🧠 Working Memory: Transient cognitive register initialized.")

    def add_message(self, role: str, content: str):
        self.conversation_buffer.append({"role": role, "content": content})
        # Keep buffer small for quick processing
        if len(self.conversation_buffer) > 20:
            self.conversation_buffer.pop(0)

    def set_task(self, task_description: str):
        self.current_task = task_description
        print(f"🎯 Working Memory: Primary focal task set -> '{task_description}'")

    def get_snapshot(self) -> Dict[str, Any]:
        return {
            "current_task": self.current_task,
            "buffer_length": len(self.conversation_buffer),
            "mood": self.active_mood,
            "vars": self.variables
        }

    def clear(self):
        self.current_task = None
        self.conversation_buffer.clear()
        self.variables.clear()
        print("🧠 Working Memory: Purged active registers.")
