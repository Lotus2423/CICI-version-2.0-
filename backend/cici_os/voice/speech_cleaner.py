from __future__ import annotations

import re

"""Text cleaning for TTS output - removes markdown, URLs, emojis."""

CLEAN_PATTERNS = [
    (r"\*\*([^*]+)\*\*", r"\1"),           # **bold** -> bold
    (r"__([^_]+)__", r"\1"),               # __bold__ -> bold
    (r"\*([^*]+)\*", r"\1"),               # *italic* -> italic
    (r"_([^_]+)_", r"\1"),                 # _italic_ -> italic
    (r"`([^`]+)`", r"\1"),                 # `code` -> code
    (r"#{1,6}\s*", ""),                    # # headers
    (r"\[([^\]]+)\]\([^)]+\)", r"\1"),     # [link](url) -> link
    (r"https?://\S+", ""),                  # URLs
    (r"[🎯🎉😊😢😡😴😉🤩🥺😎🤔💡⚡🚀🎵📁🌐🤖💻📱⏰🌤️🌧️❄️💨🔋💾🧠👁️👂🗣️🎤🔊🔇✅❌⚠️ℹ️📝📋📊📈📉💰💎🏆🎁🎂🎈]", ""),  # Emojis
    (r"\s+", " "),                          # Multiple spaces
]

EMOJI_PATTERN = re.compile(
    "["
    "\U0001F600-\U0001F64F"  # emoticons
    "\U0001F300-\U0001F5FF"  # symbols & pictographs
    "\U0001F680-\U0001F6FF"  # transport & map symbols
    "\U0001F1E0-\U0001F1FF"  # flags (iOS)
    "\U00002500-\U00002BEF"  # various symbols
    "\U00002702-\U000027B0"
    "\U000024C2-\U0001F251"
    "]+",
    flags=re.UNICODE,
)


def clean_for_speech(text: str) -> str:
    """Clean text for TTS - remove markdown, URLs, emojis."""
    cleaned = text
    for pattern, replacement in CLEAN_PATTERNS:
        cleaned = re.sub(pattern, replacement, cleaned)
    cleaned = EMOJI_PATTERN.sub("", cleaned)
    return cleaned.strip()


def split_sentences(text: str) -> list[str]:
    """Split text into sentences for streaming TTS."""
    # Split by sentence endings, keep the delimiter
    sentences = re.split(r"(?<=[.!?।])\s+", text.strip())
    return [s.strip() for s in sentences if s.strip()]