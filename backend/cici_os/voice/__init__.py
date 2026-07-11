from __future__ import annotations

"""Placeholder modules for voice pipeline - to be implemented with actual engines."""

# wake_word_engine.py
class WakeWordEngine:
    def __init__(self, model_path: str = None):
        self.model_path = model_path
        self._running = False

    async def start(self):
        self._running = True

    async def stop(self):
        self._running = False

    async def process_audio(self, audio_chunk: bytes) -> bool:
        """Returns True if wake word detected."""
        return False


# vad_engine.py
class VADEngine:
    def __init__(self, threshold: float = 0.5):
        self.threshold = threshold

    def is_speech(self, audio_chunk: bytes) -> bool:
        return False


# stt_engine.py
class STTEngine:
    def __init__(self, model_size: str = "base"):
        self.model_size = model_size

    async def transcribe_stream(self, audio_stream) -> str:
        return ""

    async def transcribe(self, audio_bytes: bytes) -> str:
        return ""


# tts_engine.py
class TTSEngine:
    def __init__(self, voice: str = "af_heart"):
        self.voice = voice

    async def synthesize(self, text: str) -> bytes:
        return b""

    async def synthesize_stream(self, text: str):
        yield b""


# speech_cleaner.py
import re

class SpeechCleaner:
    CLEAN_PATTERNS = [
        (r"\*\*|__|\*|_|`|#", ""),
        (r"\[([^\]]+)\]\([^)]+\)", r"\1"),
        (r"https?://\S+", ""),
        (r"[🎉🚀🤖💡⚡🔥💻🎯📋📝✅❌⚠️ℹ️📝📋📊📈📉💰💎🏆🎁🎂🎈]", ""),
    ]

    @classmethod
    def clean(cls, text: str) -> str:
        cleaned = text
        for pattern, replacement in cls.CLEAN_PATTERNS:
            cleaned = re.sub(pattern, replacement, cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned