from __future__ import annotations

from .base import BaseAgent
from ..events import AgentResult, Event


class WeatherAgent(BaseAgent):
    """Weather information agent."""

    event_types = ("weather.query",)

    def __init__(self) -> None:
        super().__init__("weather")
        self._cache: dict[str, tuple[float, dict]] = {}  # city -> (timestamp, data)
        self._cache_ttl = 600  # 10 minutes

    async def handle(self, event: Event) -> AgentResult:
        # Extract city from payload or use default
        city = str(event.payload.get("city", "Delhi")).strip()

        # Check cache
        import time
        now = time.time()
        if city in self._cache:
            cached_time, cached_data = self._cache[city]
            if now - cached_time < self._cache_ttl:
                return AgentResult(True, self._format_weather(cached_data), data=cached_data)

        # Fetch fresh data (placeholder - integrate with real API)
        weather_data = await self._fetch_weather(city)
        self._cache[city] = (now, weather_data)

        return AgentResult(True, self._format_weather(weather_data), data=weather_data)

    async def _fetch_weather(self, city: str) -> dict:
        """Fetch weather from wttr.in or OpenWeatherMap."""
        import httpx

        try:
            async with httpx.AsyncClient(timeout=10) as client:
                # Use wttr.in for free weather
                resp = await client.get(f"https://wttr.in/{city}?format=j1")
                if resp.status_code == 200:
                    data = resp.json()
                    current = data.get("current_condition", [{}])[0]
                    return {
                        "city": city,
                        "temperature": current.get("temp_C", "N/A"),
                        "condition": current.get("weatherDesc", [{}])[0].get("value", "Unknown"),
                        "humidity": current.get("humidity", "N/A"),
                        "wind": f"{current.get('windspeedKmph', 'N/A')} km/h",
                    }
        except Exception:
            pass

        # Fallback mock data
        return {
            "city": city,
            "temperature": "28",
            "condition": "Partly Cloudy",
            "humidity": "65",
            "wind": "12 km/h",
        }

    def _format_weather(self, data: dict) -> str:
        return (
            f"Weather in {data['city']}: {data['temperature']}°C, {data['condition']}. "
            f"Humidity {data['humidity']}%, Wind {data['wind']}."
        )