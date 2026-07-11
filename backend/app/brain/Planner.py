import asyncio
from typing import List, Dict, Any

class JARVISPlanner:
    def __init__(self):
        print("📋 JARVIS Multi-Step Planner active: complex workflow compilation engine loaded.")

    def compile_plan(self, prompt: str) -> List[Dict[str, Any]]:
        """
        Translates a single high-level command (e.g. "set up my project") into sequential actions.
        """
        plan = []
        prompt_lower = prompt.lower()

        if "set up" in prompt_lower or "project" in prompt_lower or "dev" in prompt_lower:
            plan = [
                {"step": 1, "action": "open_folder", "args": {"path": "~/projects/jarvis"}},
                {"step": 2, "action": "run_terminal", "args": {"cmd": "npm install"}},
                {"step": 3, "action": "run_terminal", "args": {"cmd": "npm run dev"}},
                {"step": 4, "action": "open_app", "args": {"app": "VS Code"}},
                {"step": 5, "action": "open_app", "args": {"app": "Google Chrome", "url": "http://localhost:3000"}}
            ]
        elif "cleanup" in prompt_lower or "clear" in prompt_lower:
            plan = [
                {"step": 1, "action": "kill_process", "args": {"name": "node.exe"}},
                {"step": 2, "action": "kill_process", "args": {"name": "chrome.exe"}},
                {"step": 3, "action": "system_alert", "args": {"message": "Memory cache cleared, Sir."}}
            ]
        else:
            plan = [
                {"step": 1, "action": "general_chat", "args": {"text": prompt}}
            ]

        return plan
