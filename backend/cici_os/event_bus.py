from __future__ import annotations

import asyncio
import logging
from collections import defaultdict
from collections.abc import Awaitable, Callable
from typing import Any

from .events import Event, EventHandler


class EventBus:
    """Async pub/sub backbone for agent communication with request/response support."""

    def __init__(self) -> None:
        self._subscribers: dict[str, list[EventHandler]] = defaultdict(list)
        self._request_handlers: dict[str, EventHandler] = {}
        self._lock = asyncio.Lock()
        self._logger = logging.getLogger("cici.event_bus")
        self._pending_requests: dict[str, asyncio.Future] = {}

    async def subscribe(self, event_type: str, handler: EventHandler) -> None:
        async with self._lock:
            self._subscribers[event_type].append(handler)

    async def unsubscribe(self, event_type: str, handler: EventHandler) -> None:
        async with self._lock:
            if handler in self._subscribers[event_type]:
                self._subscribers[event_type].remove(handler)

    async def publish(self, event: Event) -> None:
        async with self._lock:
            handlers = list(self._subscribers.get(event.type, []))
            handlers.extend(self._subscribers.get("*", []))

        if not handlers:
            self._logger.debug("No subscribers for event type %s", event.type)
            return

        results = await asyncio.gather(
            *(handler(event) for handler in handlers),
            return_exceptions=True,
        )
        for result in results:
            if isinstance(result, Exception):
                self._logger.exception("Event handler failed", exc_info=result)

    async def request(self, event: Event, timeout: float = 30.0) -> Event | None:
        """Send a request and wait for a response with matching correlation_id."""
        future: asyncio.Future[Event] = asyncio.get_event_loop().create_future()
        correlation_id = event.correlation_id

        async def response_handler(response_event: Event) -> None:
            if response_event.correlation_id == correlation_id:
                if not future.done():
                    future.set_result(response_event)

        await self.subscribe(correlation_id, response_handler)

        try:
            await self.publish(event)
            return await asyncio.wait_for(future, timeout=timeout)
        except asyncio.TimeoutError:
            self._logger.warning("Request timed out: %s", event.type)
            return None
        finally:
            await self.unsubscribe(correlation_id, response_handler)

    def get_subscriber_count(self, event_type: str) -> int:
        return len(self._subscribers.get(event_type, []))