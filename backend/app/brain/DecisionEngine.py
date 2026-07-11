from typing import Dict, Any

class JARVISDecisionEngine:
    def __init__(self):
        print("🧠 Decision Engine initialized: local and semantic heuristics active.")

    def calculate_importance(self, user_text: str) -> float:
        """
        Calculates the memory preservation priority value between 0.0 and 1.0.
        Higher priority triggers automatic long-term memory SQLite or Chroma vector persistence.
        """
        text = user_text.lower()
        importance = 0.1
        
        # Keywords boosting priority
        high_val_keywords = ["my name", "i love", "my favorite", "remember that", "important", "alert", "password", "key", "secret"]
        mid_val_keywords = ["schedule", "meeting", "code", "project", "todo", "buy", "read"]

        for kw in high_val_keywords:
            if kw in text:
                importance += 0.5
        for kw in mid_val_keywords:
            if kw in text:
                importance += 0.25

        return min(importance, 1.0)

    def route_query_type(self, text: str) -> str:
        """
        Classifies user query route path:
        - local_automation: system adjustments/launches
        - hardware_arduino: physical serial movements
        - memory_lookup: fetch records
        - cognitive_cloud: pass to external LLM (Gemini/OpenAI)
        """
        cleaned = text.lower()
        if any(w in cleaned for w in ["open", "vscode", "chrome", "run command", "terminal", "screenshot"]):
            return "local_automation"
        elif any(w in cleaned for w in ["look at", "camera", "detect face", "see", "vision"]):
            return "vision_opencv"
        elif any(w in cleaned for w in ["head", "move", "servo", "serial", "arduino", "esp32"]):
            return "hardware_arduino"
        elif any(w in cleaned for w in ["what did i say", "recall", "do you remember", "memory history"]):
            return "memory_lookup"
        else:
            return "cognitive_cloud"
