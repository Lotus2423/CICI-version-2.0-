from __future__ import annotations

"""Speech-to-Text engine (Faster Whisper)."""

import logging

logger = logging.getLogger("cici.voice.stt")


class STTEngine:
    def __init__(self, model_size: str = "small", language: str = "en"):
        self.model_size = model_size
        self.language = language
        self._model = None

    async def initialize(self):
        """Load Faster Whisper model."""
        try:
            from faster_whisper import WhisperModel
            self._model = WhisperModel(self.model_size, device="cpu", compute_type="int8")
            logger.info("Faster Whisper model '%s' loaded", self.model_size)
        except Exception as e:
            logger.warning("Could not load Faster Whisper: %s", e)

    async def transcribe(self, audio_data: bytes) -> str:
        """Transcribe audio bytes to text."""
        if self._model is None:
            return ""

        try:
            import numpy as np
            import io
            import soundfile as sf

            # Convert bytes to numpy array
            audio_array, sample_rate = sf.read(io.BytesIO(audio_data))
            if len(audio_array.shape) > 1:
                audio_array = audio_array.mean(axis=1)  # Convert to mono

            # Resample to 16kHz if needed
            if sample_rate != 16000:
                import scipy.signal
                audio_array = scipy.signal.resample(
                    audio_array, int(len(audio_array) * 16000 / sample_rate)
                )

            segments, _ = self._model.transcribe(audio_array, language=self.language)
            return " ".join(segment.text for segment in segments)
        except Exception as e:
            logger.exception("STT transcription failed")
            return ""