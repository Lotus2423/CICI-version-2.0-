from __future__ import annotations

import urllib.parse
import webbrowser

from .base import BaseAgent
from ..events import AgentResult, Event


class BrowserAgent(BaseAgent):
    event_types = ("browser.open", "browser.search")

    _shortcuts = {
        "youtube": "https://www.youtube.com",
        "google": "https://www.google.com",
        "gmail": "https://mail.google.com",
        "github": "https://github.com",
        "chatgpt": "https://chat.openai.com",
    }

    def __init__(self) -> None:
        super().__init__("browser")

    async def handle(self, event: Event) -> AgentResult:
        if event.type == "browser.search":
            query = str(event.payload.get("query", "")).strip()
            if not query:
                return AgentResult(False, "Search query is empty.")
            url = f"https://www.google.com/search?q={urllib.parse.quote_plus(query)}"
            webbrowser.open(url)
            return AgentResult(True, f"Searching Google for {query}.", data={"target_type": "google_search", "resolved_target": url})

        target = str(event.payload.get("target", "")).strip().lower()
        if not target:
            return AgentResult(False, "Browser target is empty.")

        url = self._shortcuts.get(target, target)
        if not url.startswith(("http://", "https://")):
            url = f"https://{url}"

        webbrowser.open(url)
        return AgentResult(True, f"Opening {target}.", data={"target_type": "website", "resolved_target": url})

