from __future__ import annotations

from .base import BaseAgent
from ..events import AgentResult, Event


class ChiefAgent(BaseAgent):
    """Orchestrator agent - routes high-level intents to specialized agents.
    Does not use LLM for simple routing decisions."""

    event_types = ("system.startup", "system.shutdown", "agent.register", "agent.health")

    def __init__(self) -> None:
        super().__init__("chief")

    async def handle(self, event: Event) -> AgentResult:
        if event.type == "system.startup":
            return self.create_result(True, "Chief agent online", data={"status": "ready"})

        if event.type == "system.shutdown":
            return self.create_result(True, "Chief agent shutting down", data={"status": "shutdown"})

        if event.type == "agent.health":
            return self.create_result(True, "Health check acknowledged", data={"agent": self.agent_id})

        return self.create_result(False, f"Unknown event type: {event.type}")