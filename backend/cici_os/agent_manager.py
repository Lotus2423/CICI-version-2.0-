from __future__ import annotations

import asyncio
import logging
from typing import Any

from .agents.base import BaseAgent
from .events import AgentResult, Event


class AgentManager:
    def __init__(self) -> None:
        self._agents: dict[str, BaseAgent] = {}
        self._routes: dict[str, str] = {}
        self._logger = logging.getLogger("cici.agent_manager")
        self._health_checks: dict[str, bool] = {}

    def register(self, agent: BaseAgent) -> None:
        if agent.agent_id in self._agents:
            self._logger.warning("Agent %s already registered, replacing", agent.agent_id)
        self._agents[agent.agent_id] = agent
        for event_type in agent.event_types:
            if event_type in self._routes:
                self._logger.warning(
                    "Event type %s already routed to %s, overriding to %s",
                    event_type,
                    self._routes[event_type],
                    agent.agent_id,
                )
            self._routes[event_type] = agent.agent_id
        self._health_checks[agent.agent_id] = True
        self._logger.info("Registered agent: %s (events: %s)", agent.agent_id, agent.event_types)

    def unregister(self, agent_id: str) -> None:
        if agent_id in self._agents:
            agent = self._agents.pop(agent_id)
            for event_type in agent.event_types:
                if self._routes.get(event_type) == agent_id:
                    del self._routes[event_type]
            self._health_checks.pop(agent_id, None)
            self._logger.info("Unregistered agent: %s", agent_id)

    async def dispatch(self, event: Event) -> AgentResult:
        agent_id = self._routes.get(event.type)
        if not agent_id:
            return AgentResult(False, f"No agent registered for event {event.type}.")

        agent = self._agents.get(agent_id)
        if not agent:
            return AgentResult(False, f"Agent {agent_id} not found for event {event.type}.")

        try:
            self._logger.debug("Dispatching %s to agent %s", event.type, agent_id)
            result = await agent.handle(event)
            self._health_checks[agent_id] = result.success
            return result
        except Exception as e:
            self._logger.exception("Agent %s failed to handle %s", agent_id, event.type)
            self._health_checks[agent_id] = False
            return AgentResult(False, f"Agent {agent_id} error: {e}")

    async def dispatch_with_fallback(
        self, event: Event, fallback_event_type: str
    ) -> AgentResult:
        result = await self.dispatch(event)
        if not result.success and fallback_event_type in self._routes:
            fallback_event = Event(
                type=fallback_event_type,
                source=event.source,
                target="router",
                payload=event.payload,
                correlation_id=event.correlation_id,
            )
            return await self.dispatch(fallback_event)
        return result

    def registered_agents(self) -> list[str]:
        return sorted(self._agents.keys())

    def get_agent(self, agent_id: str) -> BaseAgent | None:
        return self._agents.get(agent_id)

    def get_agent_health(self) -> dict[str, bool]:
        return self._health_checks.copy()

    async def initialize_all(self) -> None:
        for agent in self._agents.values():
            if hasattr(agent, "initialize") and callable(agent.initialize):
                try:
                    await agent.initialize()
                    self._logger.info("Initialized agent: %s", agent.agent_id)
                except Exception as e:
                    self._logger.exception("Failed to initialize agent %s", agent.agent_id)

    async def shutdown_all(self) -> None:
        for agent in self._agents.values():
            if hasattr(agent, "shutdown") and callable(agent.shutdown):
                try:
                    await agent.shutdown()
                    self._logger.info("Shutdown agent: %s", agent.agent_id)
                except Exception as e:
                    self._logger.exception("Error shutting down agent %s", agent.agent_id)