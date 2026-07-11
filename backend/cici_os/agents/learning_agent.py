from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

from .base import BaseAgent
from ..events import AgentResult, Event


class LearningAgent(BaseAgent):
    """Self-learning agent - observes user actions and generates automation skills."""

    event_types = (
        "learning.train",
        "learning.save",
        "learning.list",
        "learning.execute",
        "learning.delete",
    )

    def __init__(self, storage_path: str = "backend/skills.json") -> None:
        super().__init__("learning")
        self.storage_path = Path(storage_path)
        self.storage_path.parent.mkdir(parents=True, exist_ok=True)
        self._skills: dict[str, dict] = {}
        self._training_session: dict | None = None
        self._load_skills()

    def _load_skills(self) -> None:
        if self.storage_path.exists():
            try:
                self._skills = json.loads(self.storage_path.read_text())
            except Exception:
                self._skills = {}

    def _save_skills(self) -> bool:
        try:
            self.storage_path.write_text(json.dumps(self._skills, indent=2))
            return True
        except Exception:
            return False

    async def handle(self, event: Event) -> AgentResult:
        action = event.type.replace("learning.", "")

        if action == "train":
            return await self._start_training(event)
        elif action == "save":
            return await self._save_training(event)
        elif action == "list":
            return self._list_skills()
        elif action == "execute":
            return await self._execute_skill(event)
        elif action == "delete":
            return self._delete_skill(event)

        return AgentResult(False, f"Unknown learning action: {action}")

    async def _start_training(self, event: Event) -> AgentResult:
        trigger = str(event.payload.get("trigger", "")).strip()
        if not trigger:
            return AgentResult(False, "Trigger phrase required for training")

        self._training_session = {
            "trigger": trigger.lower(),
            "steps": [],
            "started_at": time.time(),
        }
        return AgentResult(
            True,
            f"Training started for trigger: '{trigger}'. Perform actions now, then say 'save training'.",
            data={"trigger": trigger, "status": "recording"},
        )

    async def _save_training(self, event: Event) -> AgentResult:
        if not self._training_session:
            return AgentResult(False, "No active training session")

        trigger = self._training_session["trigger"]
        if trigger in self._skills:
            return AgentResult(False, f"Skill '{trigger}' already exists. Use different trigger.")

        self._skills[trigger] = {
            "trigger": trigger,
            "steps": self._training_session["steps"],
            "created_at": time.time(),
            "step_count": len(self._training_session["steps"]),
        }

        if self._save_skills():
            self._training_session = None
            return AgentResult(True, f"Skill '{trigger}' saved with {len(self._skills[trigger]['steps'])} steps")
        return AgentResult(False, "Failed to save skill")

    def _list_skills(self) -> AgentResult:
        skills = [
            {"trigger": k, "steps": v["step_count"], "created": v["created_at"]}
            for k, v in self._skills.items()
        ]
        return AgentResult(True, f"Learned skills: {len(skills)}", data={"skills": skills})

    async def _execute_skill(self, event: Event) -> AgentResult:
        trigger = str(event.payload.get("trigger", "")).strip().lower()
        if trigger not in self._skills:
            return AgentResult(False, f"Skill '{trigger}' not found")

        skill = self._skills[trigger]
        results = []

        # Execute steps - would integrate with automation agent
        for i, step in enumerate(skill["steps"]):
            step_type = step.get("type")
            step_data = step.get("data", {})
            results.append({"step": i + 1, "type": step_type, "status": "simulated"})
            self._logger.info("Executing skill step %d: %s", i + 1, step_type)

        return AgentResult(
            True,
            f"Executed skill '{trigger}' ({len(results)} steps)",
            data={"trigger": trigger, "results": results},
        )

    def _delete_skill(self, event: Event) -> AgentResult:
        trigger = str(event.payload.get("trigger", "")).strip().lower()
        if trigger in self._skills:
            del self._skills[trigger]
            self._save_skills()
            return AgentResult(True, f"Skill '{trigger}' deleted")
        return AgentResult(False, f"Skill '{trigger}' not found")

    def record_step(self, step_type: str, data: dict[str, Any]) -> None:
        """Called externally to record a step during training."""
        if self._training_session:
            self._training_session["steps"].append({"type": step_type, "data": data, "timestamp": time.time()})