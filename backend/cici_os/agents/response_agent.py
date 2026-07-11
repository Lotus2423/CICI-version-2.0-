from __future__ import annotations

import re
from typing import Any

from .base import BaseAgent
from ..events import AgentResult, Event


class ResponseAgent(BaseAgent):
    """Formats agent results into natural speech/text output."""

    event_types = ("response.format", "response.clean", "response.summarize")

    # Patterns to remove from speech output
    CLEAN_PATTERNS = [
        (r"\*\*([^*]+)\*\*", r"\1"),  # **bold** -> bold
        (r"\*([^*]+)\*", r"\1"),      # *italic* -> italic
        (r"`([^`]+)`", r"\1"),        # `code` -> code
        (r"#{1,6}\s*", ""),           # # headers
        (r"\[([^\]]+)\]\([^)]+\)", r"\1"),  # [link](url) -> link
        (r"https?://\S+", ""),         # URLs
        (r"[🎉🚀🤖💡⚡🔥💻🎯📋📝✅❌⚠️🔍🎨🎵🤝💪👍👎😊😢😡😴😉🤔🎈🎁🏆🥇]", ""),  # Emojis
    ]

    def __init__(self) -> None:
        super().__init__("response")

    async def handle(self, event: Event) -> AgentResult:
        action = event.type.replace("response.", "")

        if action == "format":
            return self._format_response(event)
        elif action == "clean":
            return self._clean_text(event)
        elif action == "summarize":
            return self._summarize(event)

        return AgentResult(False, f"Unknown response action: {action}")

    def _format_response(self, event: Event) -> AgentResult:
        """Format agent result into speech-ready text."""
        text = str(event.payload.get("text", ""))
        emotion = str(event.payload.get("emotion", "neutral"))
        max_sentences = int(event.payload.get("max_sentences", 2))
        max_words = int(event.payload.get("max_words", 25))

        # Clean text for speech
        cleaned = self._clean_for_speech(text)

        # Limit sentences
        sentences = re.split(r"(?<=[.!?।])\s+", cleaned)
        if len(sentences) > max_sentences:
            sentences = sentences[:max_sentences]

        result = " ".join(sentences).strip()

        # Limit words
        words = result.split()
        if len(words) > max_words:
            result = " ".join(words[:max_words]) + "..."

        return AgentResult(
            True,
            result,
            data={
                "text": result,
                "emotion": emotion,
                "word_count": len(result.split()),
                "sentence_count": len(sentences),
            },
        )

    def _clean_text(self, event: Event) -> AgentResult:
        text = str(event.payload.get("text", ""))
        cleaned = self._clean_for_speech(text)
        return AgentResult(True, cleaned, data={"original": text, "cleaned": cleaned})

    def _clean_for_speech(self, text: str) -> str:
        """Remove markdown, URLs, emojis for TTS."""
        cleaned = text
        for pattern, replacement in self.CLEAN_PATTERNS:
            cleaned = re.sub(pattern, replacement, cleaned)

        # Clean up extra whitespace
        cleaned = re.sub(r"\s+", " ", cleaned).strip()

        # Remove leading/trailing punctuation that sounds weird
        cleaned = cleaned.strip(" .,;:!?")

        return cleaned

    def _summarize(self, event: Event) -> AgentResult:
        text = str(event.payload.get("text", ""))
        max_length = int(event.payload.get("max_length", 100))

        if len(text) <= max_length:
            return AgentResult(True, text)

        # Simple truncation at sentence boundary
        truncated = text[:max_length]
        last_period = max(truncated.rfind("."), truncated.rfind("!"), truncated.rfind("?"))
        if last_period > max_length * 0.5:
            truncated = truncated[:last_period + 1]

        return AgentResult(True, truncated.strip() + "...", data={"truncated": True})