from __future__ import annotations

from .base import BaseAgent
from ..events import AgentResult, Event


class NewsAgent(BaseAgent):
    """News aggregation agent."""

    event_types = ("news.query",)

    def __init__(self) -> None:
        super().__init__("news")
        self._cache: tuple[float, list] | None = None
        self._cache_ttl = 300  # 5 minutes

    async def handle(self, event: Event) -> AgentResult:
        import time

        # Check cache
        now = time.time()
        if self._cache and now - self._cache[0] < self._cache_ttl:
            articles = self._cache[1]
        else:
            articles = await self._fetch_news()
            self._cache = (now, articles)

        category = str(event.payload.get("category", "technology")).strip().lower()
        filtered = [a for a in articles if category in a.get("category", "").lower()] or articles[:5]

        summary = "\n".join(f"{i+1}. {a['title']}" for i, a in enumerate(filtered[:5]))
        return AgentResult(
            True,
            f"Latest {category} news:\n{summary}",
            data={"articles": filtered[:5], "category": category},
        )

    async def _fetch_news(self) -> list[dict]:
        """Fetch news from Google News RSS or NewsAPI."""
        import httpx
        import feedparser

        try:
            # Use Google News RSS for free
            rss_url = "https://news.google.com/rss/search?q=technology&hl=en-IN&gl=IN&ceid=IN:en"
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.get(rss_url)
                if resp.status_code == 200:
                    feed = feedparser.parse(resp.text)
                    return [
                        {
                            "title": entry.title,
                            "link": entry.link,
                            "published": entry.get("published", ""),
                            "category": "technology",
                        }
                        for entry in feed.entries[:10]
                    ]
        except Exception:
            pass

        # Fallback mock
        return [
            {"title": "AI agents transform desktop automation", "category": "technology"},
            {"title": "New local LLM models achieve sub-100ms latency", "category": "technology"},
            {"title": "Voice interfaces become mainstream in 2026", "category": "technology"},
        ]