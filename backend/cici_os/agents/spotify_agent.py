from __future__ import annotations

from .base import BaseAgent
from ..events import AgentResult, Event


class SpotifyAgent(BaseAgent):
    """Spotify control agent."""

    event_types = ("spotify.play", "spotify.pause", "spotify.next", "spotify.prev", "spotify.search", "spotify.volume")

    def __init__(self) -> None:
        super().__init__("spotify")
        self._token = None

    async def handle(self, event: Event) -> AgentResult:
        action = event.type.replace("spotify.", "")

        if action == "play":
            query = str(event.payload.get("query", "")).strip()
            if query:
                return AgentResult(True, f"Searching and playing: {query}", data={"action": "search_play", "query": query})
            return AgentResult(True, "Resuming playback", data={"action": "play"})

        elif action == "pause":
            return AgentResult(True, "Playback paused", data={"action": "pause"})

        elif action == "next":
            return AgentResult(True, "Skipping to next track", data={"action": "next"})

        elif action == "prev":
            return AgentResult(True, "Playing previous track", data={"action": "prev"})

        elif action == "search":
            query = str(event.payload.get("query", "")).strip()
            if not query:
                return AgentResult(False, "Search query required")
            return AgentResult(True, f"Searching Spotify for: {query}", data={"action": "search", "query": query})

        elif action == "volume":
            vol = int(str(event.payload.get("level", "50")).strip() or 50)
            vol = max(0, min(100, vol))
            return AgentResult(True, f"Volume set to {vol}%", data={"action": "volume", "level": vol})

        return AgentResult(False, f"Unknown Spotify action: {action}")