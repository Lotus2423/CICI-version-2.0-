import os
from typing import Dict, Any, List
from backend.open_engine import OpenAnythingEngine
from backend.automation import AutomationManager
from backend.memory import MemoryManager
from backend.ai import AIEngine
from backend.utils import log_event

class JARVISRouter:
    def __init__(self):
        self.open_engine = OpenAnythingEngine()
        self.automation_mgr = AutomationManager()
        self.memory_mgr = MemoryManager()
        self.ai_engine = AIEngine()
        print("[JARVISRouter] Core Neural pipeline established successfully.")

    async def route_command(self, user_text: str) -> Dict[str, Any]:
        """
        Processes commands through the priority pipeline:
        1. Parse Voice transcript
        2. Detect Intent via Regex
        3. Try Open Anything Engine (Websites, Apps, Folders, Searches)
        4. Try Custom Learned Automations
        5. Sync with SQLite/JSON Memory
        6. Query Gemini AI Fallback (if still unresolved)
        7. Start Self-Learning Trigger (only if totally unknown)
        """
        log_event("pipeline", f"Incoming command: '{user_text}'")
        
        # 1. Voice input already converted to text
        text_clean = user_text.strip().lower()

        # Save voice command to memory
        self.memory_mgr.add_conversation("user", user_text)

        # 2 & 3. Intent Detection & Open Anything Engine
        intent, query = self.open_engine.parse_intent(user_text)
        log_event("intent", f"Detected Intent: {intent} // Query: {query}")

        if intent != "UNKNOWN":
            engine_res = self.open_engine.execute_target(intent, query)
            if engine_res.get("success") and not engine_res.get("trigger_self_learning"):
                log_event("open_engine", f"Successfully resolved and launched target.")
                # Save success state to memory
                self.memory_mgr.add_conversation("assistant", engine_res["response_text"])
                return {
                    "pipeline_step": "Open Anything Engine",
                    "success": True,
                    "target_type": engine_res["target_type"],
                    "resolved_target": engine_res["resolved_target"],
                    "speech_response": engine_res["response_text"],
                    "trigger_self_learning": False
                }

        # 4. Custom Learned Automation Lookup (Automation module)
        custom_res = self.automation_mgr.execute_custom(text_clean)
        if custom_res.get("success"):
            log_event("automation", f"Learned macro triggered.")
            self.memory_mgr.add_conversation("assistant", custom_res["message"])
            return {
                "pipeline_step": "Custom Automation",
                "success": True,
                "target_type": "macro",
                "resolved_target": text_clean,
                "speech_response": custom_res["message"],
                "trigger_self_learning": False
            }

        # 5 & 6. AI Fallback (Memory synced before calling AI)
        log_event("ai_fallback", f"Command unmatched locally. Querying Gemini AI...")
        ai_reply = await self.ai_engine.generate_response(user_text)
        self.memory_mgr.add_conversation("assistant", ai_reply)

        # 7. Check if command seems like an unresolved "open" request to suggest Self-Learning
        is_unresolved_open = any(w in text_clean for w in ["open", "launch", "run", "start", "go to", "visit"])
        
        # If it's an unresolved open request, we offer self learning as the last priority
        trigger_learning = is_unresolved_open or "teach" in text_clean

        if trigger_learning:
            speech_out = f"Sorry Boss, I could not find '{query}' in your local apps or folders. Would you like to teach me this automation?"
        else:
            speech_out = ai_reply

        return {
            "pipeline_step": "AI Fallback / Self Learning",
            "success": not trigger_learning,
            "target_type": "ai_response",
            "resolved_target": None,
            "speech_response": speech_out,
            "trigger_self_learning": trigger_learning
        }
