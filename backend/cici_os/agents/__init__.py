"""CICI OS agent implementations."""

from .base import BaseAgent
from .browser_agent import BrowserAgent
from .calendar_agent import CalendarAgent
from .chief_agent import ChiefAgent
from .desktop_agent import DesktopAgent
from .email_agent import EmailAgent
from .github_agent import GitHubAgent
from .intent_agent import IntentAgent
from .learning_agent import LearningAgent
from .news_agent import NewsAgent
from .plugin_agent import PluginAgent
from .response_agent import ResponseAgent
from .robot_agent import RobotAgent
from .spotify_agent import SpotifyAgent
from .system_agent import SystemAgent
from .vision_agent import VisionAgent
from .weather_agent import WeatherAgent

__all__ = [
    "BaseAgent",
    "BrowserAgent",
    "CalendarAgent",
    "ChiefAgent",
    "DesktopAgent",
    "EmailAgent",
    "GitHubAgent",
    "IntentAgent",
    "LearningAgent",
    "NewsAgent",
    "PluginAgent",
    "ResponseAgent",
    "RobotAgent",
    "SpotifyAgent",
    "SystemAgent",
    "VisionAgent",
    "WeatherAgent",
]