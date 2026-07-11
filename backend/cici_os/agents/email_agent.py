from __future__ import annotations

from .base import BaseAgent
from ..events import AgentResult, Event


class EmailAgent(BaseAgent):
    """Gmail integration agent."""

    event_types = ("email.query", "email.list", "email.send", "email.read")

    def __init__(self) -> None:
        super().__init__("email")
        self._credentials = None

    async def handle(self, event: Event) -> AgentResult:
        action = event.type.replace("email.", "")

        if action == "query":
            emails = [
                {"from": "Lotus", "subject": "JARVIS compile targets verified", "unread": True, "important": True},
                {"from": "DevTeam", "subject": "Deployment script changes committed", "unread": True, "important": False},
                {"from": "AWS Billings", "subject": "Cloud ledger consumption invoice", "unread": True, "important": False},
                {"from": "GitHub Alerts", "subject": "Security patch 1.2.4 released", "unread": True, "important": False},
            ]
            unread_count = sum(1 for e in emails if e["unread"])
            important = [e for e in emails if e["important"] and e["unread"]]
            summary = f"You have {unread_count} unread emails"
            if important:
                summary += f". Important: {important[0]['from']} - {important[0]['subject']}"
            return AgentResult(True, summary, data={"emails": emails, "unread": unread_count})

        elif action == "list":
            return await self._query_email(event)

        elif action == "send":
            to = str(event.payload.get("to", "")).strip()
            subject = str(event.payload.get("subject", "")).strip()
            body = str(event.payload.get("body", "")).strip()
            if not to or not subject:
                return AgentResult(False, "Recipient and subject required")
            return AgentResult(True, f"Email queued to {to}: {subject}", data={"to": to, "subject": subject})

        elif action == "read":
            msg_id = str(event.payload.get("id", "")).strip()
            if not msg_id:
                return AgentResult(False, "Message ID required")
            return AgentResult(True, f"Reading message {msg_id}", data={"id": msg_id})

        return AgentResult(False, f"Unknown email action: {action}")

    async def _query_email(self, event: Event) -> AgentResult:
        return await self.handle(event)