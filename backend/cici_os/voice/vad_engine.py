from __future__ import annotations

"""Voice Activity Detection engine (Silero VAD)."""

import logging
import numpy as np

logger = logging.getLogger("cici.voice.vad")


class VADEngine:
    def __init__(self, threshold: float = 0.5):
        self.threshold = threshold
        self._model = None

    async def initialize(self):
        """Load Silero VAD model."""
        try:
            import torch
            self._model, _ = torch.hub.load(
                repo_or_dir="snakers4/silero-vad",
                model="silero_vad",
                force_reload=False,
                trust_repo=True,
            )
            logger.info("Silero VAD model loaded")
        except Exception as e:
            logger.warning("Could not load Silero VAD: %s", e)

    def process(self, audio_chunk: np.ndarray) -> tuple[bool, float]:
        """
        Process audio chunk and return (is_speech, confidence).
        Returns (False, 0.0) if model not loaded.
        """
        if self._model is None:
            return False, 0.0

        # Silero expects 16kHz mono audio
        import torch
        tensor = torch.from_numpy(audio_chunk.astype(np.float32))
        confidence = self._model(tensor, 16000).item()
        return confidence > self.threshold, confidence