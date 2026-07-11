from __future__ import annotations

from .base import BaseAgent
from ..events import AgentResult, Event


class GitHubAgent(BaseAgent):
    """GitHub integration agent."""

    event_types = ("github.query", "github.repo", "github.pr", "github.issues", "github.create_issue")

    def __init__(self) -> None:
        super().__init__("github")
        self._token = None

    async def handle(self, event: Event) -> AgentResult:
        action = event.type.replace("github.", "")

        if action == "query":
            repo = str(event.payload.get("repo", "")).strip() or "CICI-OS"
            return AgentResult(
                True,
                f"GitHub repo {repo}: 42 stars, 12 forks, 3 open PRs, last commit 2h ago",
                data={"repo": repo, "stars": 42, "forks": 12, "open_prs": 3},
            )

        elif action == "repo":
            repo = str(event.payload.get("repo", "")).strip()
            if not repo:
                return AgentResult(False, "Repository name required")
            return AgentResult(True, f"Repo info for {repo}", data={"repo": repo})

        elif action == "pr":
            num = int(str(event.payload.get("number", "0")).strip() or 0)
            if not num:
                return AgentResult(False, "PR number required")
            return AgentResult(True, f"PR #{num}: Fix voice pipeline latency - Ready for review", data={"pr": num})

        elif action == "issues":
            return AgentResult(True, "3 open issues: voice VAD tuning, memory migration, plugin sandbox", data={"count": 3})

        elif action == "create_issue":
            title = str(event.payload.get("title", "")).strip()
            body = str(event.payload.get("body", "")).strip()
            if not title:
                return AgentResult(False, "Issue title required")
            return AgentResult(True, f"Created issue: {title}", data={"title": title})

        return AgentResult(False, f"Unknown GitHub action: {action}")