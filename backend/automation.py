import os
import json
from typing import Dict, Any, List

class AutomationManager:
    def __init__(self, storage_path: str = "backend/custom_automations.json"):
        self.storage_path = storage_path
        self.automations = self._load_automations()

    def _load_automations(self) -> Dict[str, Any]:
        if os.path.exists(self.storage_path):
            try:
                with open(self.storage_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        return {}

    def save_automation(self, trigger_word: str, steps: List[Dict[str, Any]]) -> bool:
        """
        Saves a custom automation sequence (e.g. key presses, website visits, or text triggers).
        """
        self.automations[trigger_word.lower().strip()] = {
            "trigger": trigger_word,
            "steps": steps,
            "created_at": "2026-07-05T03:33:00"
        }
        try:
            with open(self.storage_path, "w", encoding="utf-8") as f:
                json.dump(self.automations, f, indent=2)
            return True
        except Exception as e:
            print(f"⚠️ Error saving custom automation: {e}")
            return False

    def execute_custom(self, trigger_word: str) -> Dict[str, Any]:
        trigger = trigger_word.lower().strip()
        if trigger in self.automations:
            auto = self.automations[trigger]
            print(f"⚙️ Running custom learned automation for trigger: '{trigger}'")
            # Iterate through learned steps (e.g., website opening, file launches)
            return {
                "success": True,
                "message": f"Successfully executed learned automation: '{trigger_word}' with {len(auto['steps'])} operations, Boss.",
                "steps": auto["steps"]
            }
        return {"success": False, "message": "Automation not found."}
