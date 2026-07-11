from __future__ import annotations

import logging

from .agent_manager import AgentManager
from .agents.browser_agent import BrowserAgent
from .agents.chief_agent import ChiefAgent
from .agents.desktop_agent import DesktopAgent
from .agents.email_agent import EmailAgent
from .agents.github_agent import GitHubAgent
from .agents.intent_agent import IntentAgent
from .agents.learning_agent import LearningAgent
from .agents.news_agent import NewsAgent
from .agents.plugin_agent import PluginAgent
from .agents.response_agent import ResponseAgent
from .agents.robot_agent import RobotAgent
from .agents.spotify_agent import SpotifyAgent
from .agents.system_agent import SystemAgent
from .agents.vision_agent import VisionAgent
from .agents.weather_agent import WeatherAgent
from .events import AgentResult
from .task_router import TaskRouter


class CiciKernel:
    """Core kernel orchestrating all agents via TaskRouter."""

    def __init__(self) -> None:
        self.agents = AgentManager()

        # Register core agents
        self.agents.register(ChiefAgent())
        self.agents.register(IntentAgent())
        self.agents.register(DesktopAgent())
        self.agents.register(BrowserAgent())
        self.agents.register(SystemAgent())

        # Register capability agents
        self.agents.register(WeatherAgent())
        self.agents.register(NewsAgent())
        self.agents.register(EmailAgent())
        self.agents.register(GitHubAgent())
        self.agents.register(SpotifyAgent())
        self.agents.register(RobotAgent())
        self.agents.register(VisionAgent())
        self.agents.register(LearningAgent())
        self.agents.register(PluginAgent())
        self.agents.register(ResponseAgent())

        self.router = TaskRouter(self.agents)

    async def initialize(self) -> None:
        await self.agents.initialize_all()

    async def shutdown(self) -> None:
        await self.agents.shutdown_all()

    async def handle_text_command(self, text: str) -> AgentResult:
        return await self.router.route_text(text)

    async def handle_interrupt(self) -> None:
        logger = logging.getLogger("cici.kernel")
        logger.info("Interrupt signal received - cancelling ongoing operations")
        for agent in self.agents._agents.values():
            if hasattr(agent, "cancel") and callable(agent.cancel):
                try:
                    await agent.cancel()
                except Exception as e:
                    logger.warning("Agent %s cancel failed: %s", agent.agent_id, e)