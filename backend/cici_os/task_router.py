from __future__ import annotations

from .agent_manager import AgentManager
from .events import AgentResult, Event


class TaskRouter:
    def __init__(self, agents: AgentManager) -> None:
        self._agents = agents

    async def route_text(self, text: str) -> AgentResult:
        root_event = Event(
            type="user.command",
            source="websocket",
            target="intent",
            payload={"text": text},
        )
        intent_result = await self._agents.dispatch(root_event)
        if not intent_result.success or not intent_result.event:
            intent_result.data["pipeline_step"] = "intent_analysis"
            return intent_result

        if intent_result.event.type == "ai.respond":
            return AgentResult(
                True,
                "I will need the cognitive core for that.",
                data={"target_type": "ai_response", "requires_ai": True, "text": text, "pipeline_step": "ai_fallback"},
            )

        execution_result = await self._agents.dispatch(intent_result.event)
        # Add pipeline info
        if execution_result.success:
            execution_result.data["pipeline_step"] = f"agent:{intent_result.event.type.split('.')[0]}"
        return execution_result