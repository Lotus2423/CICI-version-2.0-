from __future__ import annotations

import re

from .base import BaseAgent
from ..events import AgentResult, Event


class IntentAgent(BaseAgent):
    """Classifies user text into structured intent events for routing."""

    event_types = ("user.command",)

    # Intent patterns - order matters (most specific first)
    PATTERNS = [
        # Search patterns
        (r"^(?:search|search for|google|google for|find online|look up)\s+(.+)$", "browser.search", lambda m: {"query": m.group(1).strip()}),
        # Open/launch patterns
        (r"^(?:open|launch|start|run|go to|visit)\s+(.+)$", None, None),  # Handled specially
        # System telemetry
        (r".*\b(battery|cpu|ram|memory usage|system status|temperature|disk)\b.*", "system.telemetry", lambda m: {}),
        # Weather
        (r".*\b(weather|temperature|forecast|rain|humidity)\b.*", "weather.query", lambda m: {}),
        # News
        (r".*\b(news|headlines|latest news)\b.*", "news.query", lambda m: {}),
        # Calendar
        (r".*\b(calendar|schedule|meeting|appointment)\b.*", "calendar.query", lambda m: {}),
        # Email
        (r".*\b(email|gmail|inbox|mail)\b.*", "email.query", lambda m: {}),
        # GitHub
        (r".*\b(github|git hub|repository|repo|pull request|pr)\b.*", "github.query", lambda m: {}),
        # Spotify
        (r".*\b(spotify|music|play song|play music)\b.*", "spotify.control", lambda m: {}),
        # Automation/Skills
        (r"^(?:teach|learn|remember)\s+(.+)$", "learning.train", lambda m: {"trigger": m.group(1).strip()}),
        # Vision
        (r".*\b(look|see|camera|vision|what do you see)\b.*", "vision.analyze", lambda m: {}),
    ]

    def __init__(self) -> None:
        super().__init__("intent")

    async def handle(self, event: Event) -> AgentResult:
        text = str(event.payload.get("text", "")).strip()
        lowered = text.lower()

        if not text:
            return AgentResult(False, "No command text was provided.")

        # Handle open/launch specially to distinguish app vs website
        open_match = re.match(r"^(?:open|launch|start|run|go to|visit)\s+(.+)$", lowered)
        if open_match:
            target = re.sub(r"^(?:the|my|our)\s+", "", open_match.group(1).strip())
            website_indicators = {
                "youtube", "google", "gmail", "github", "chatgpt", "github.com",
                "stackoverflow", "reddit", "twitter", "x.com", "linkedin",
                "netflix", "spotify", "discord", "slack", "notion", "figma"
            }
            if "." in target or target in website_indicators:
                return self._result(event, "browser.open", {"target": target})
            return self._result(event, "desktop.open", {"target": target})

        # Check other patterns
        for pattern, event_type, payload_fn in self.PATTERNS:
            if event_type is None:  # Skip the open pattern (handled above)
                continue
            match = re.match(pattern, lowered)
            if match:
                payload = payload_fn(match) if payload_fn else {}
                return self._result(event, event_type, payload)

        # Default: AI response
        return self._result(event, "ai.respond", {"text": text})

    def _result(self, source_event: Event, event_type: str, payload: dict[str, str]) -> AgentResult:
        routed = Event(
            type=event_type,
            source=self.agent_id,
            target="router",
            payload=payload,
            correlation_id=source_event.correlation_id,
        )
        return AgentResult(True, "Intent routed.", event=routed, data={"intent": event_type, **payload})