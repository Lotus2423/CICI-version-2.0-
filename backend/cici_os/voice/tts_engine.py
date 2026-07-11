from __future__ import annotations

"""Text-to-Speech engine (Kokoro/Piper)."""

import logging

logger = logging.getLogger("cici.voice.tts")


class TTSEngine:
    def __init__(self, voice: str = "af_heart", speed: float = 1.0):
        self.voice = voice
        self.speed = speed
        self._pipeline = None

    async def initialize(self):
        """Load Kokoro TTS pipeline."""
        try:
            from kokoro import KPipeline
            self._pipeline = KPipeline(lang_code="a")  # American English
            logger.info("Kokoro TTS pipeline loaded")
        except Exception as e:
            logger.warning("Could not load Kokoro TTS: %s", e)
            # Fallback to Piper or system TTS
            try:
                import piper
                logger.info("Piper TTS available as fallback")
            except ImportError:
                logger.warning("No TTS engine available")

    async def synthesize(self, text: str) -> bytes:
        """Synthesize text to audio bytes (WAV format)."""
        if self._pipeline is None:
            return b""

        try:
            # Kokoro returns generator of (audio_array, sample_rate)
            generator = self._pipeline(text, voice=self.voice, speed=self.speed)
            audio_chunks = []
            for audio_array, sample_rate in generator:
                audio_chunks.append(audio_array)

            if not audio_chunks:
                return b""

            import numpy as np
            full_audio = np.concatenate(audio_chunks)

            # Convert to WAV bytes
            import io
            import soundfile as sf
            buffer = io.BytesIO()
            sf.write(buffer, full_audio, sample_rate, format="WAV")
            return buffer.getvalue()
        except Exception as e:
            logger.exception("TTS synthesis failed")
            return b""

    async def stream_synthesize(self, text: str):
        """Stream audio chunks for low-latency playback."""
        if self._pipeline is None:
            return

        try:
            generator = self._pipeline(text, voice=self.voice, speed=self.speed)
            for audio_array, sample_rate in generator:
                import io
                import soundfile as sf
                buffer = io.BytesIO()
                sf.write(buffer, audio_array, sample_rate, format="WAV")
                yield buffer.getvalue()
        except Exception as e:
            logger.exception("TTS streaming failed")