from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from typing import Any

from ..events import AgentResult, Event


class BaseAgent(ABC):
    agent_id: str
    event_types: tuple[str, ...] = ()

    def __init__(self, agent_id: str) -> None:
        self.agent_id = agent_id
        self._logger = logging.getLogger(f"cici.agent.{agent_id}")
        self._initialized = False

    @abstractmethod
    async def handle(self, event: Event) -> AgentResult:
        raise NotImplementedError

    async def initialize(self) -> None:
        """Called once during agent manager initialization."""
        self._initialized = True
        self._logger.info("Agent initialized")

    async def shutdown(self) -> None:
        """Called during graceful shutdown."""
        self._logger.info("Agent shutdown")

    def create_result(
        self,
        success: bool,
        message: str,
        event: Event | None = None,
        data: dict[str, Any] | None = None,
    ) -> AgentResult:
        return AgentResult(
            success=success,
            message=message,
            event=event,
            data=data or {},
        )

    def create_routed_event(
        self,
        source_event: Event,
        event_type: str,
        payload: dict[str, Any],
        target: str = "router",
    ) -> Event:
        return Event(
            type=event_type,
            source=self.agent_id,
            target=target,
            payload=payload,
            correlation_id=source_event.correlation_id,
        )