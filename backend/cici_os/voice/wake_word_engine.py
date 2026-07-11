from __future__ import annotations

import logging
import os
import struct
import threading
import time
from pathlib import Path
from typing import Callable, Optional

import numpy as np

logger = logging.getLogger("cici.voice.wake_word")


class WakeWordEngine:
    def __init__(
        self,
        wake_word: str = "hey cici",
        sensitivity: float = 0.5,
        access_key: Optional[str] = None,
    ):
        self.wake_word = wake_word
        self.sensitivity = sensitivity
        self.access_key = access_key or os.getenv("PORCUPINE_ACCESS_KEY")
        self._running = False
        self._thread: Optional[threading.Thread] = None
        self._callback: Optional[Callable[[], None]] = None
        self._audio_stream = None
        self._porcupine = None
        self._sample_rate = 16000
        self._frame_length = 512

    def set_callback(self, callback: Callable[[], None]) -> None:
        self._callback = callback

    def start(self) -> bool:
        if self._running:
            return True

        try:
            import pvporcupine
            self._porcupine = pvporcupine.create(
                access_key=self.access_key,
                keywords=[self.wake_word],
                sensitivities=[self.sensitivity],
            )
            self._sample_rate = self._porcupine.sample_rate
            self._frame_length = self._porcupine.frame_length

            import sounddevice as sd
            self._audio_stream = sd.InputStream(
                samplerate=self._sample_rate,
                blocksize=self._frame_length,
                dtype="int16",
                channels=1,
                callback=self._audio_callback,
            )
            self._audio_stream.start()
            self._running = True
            logger.info("Wake word engine started: %s", self.wake_word)
            return True

        except ImportError:
            logger.warning("pvporcupine not installed, using fallback wake word detection")
            return self._start_fallback()
        except Exception as e:
            logger.exception("Failed to start wake word engine: %s", e)
            return self._start_fallback()

    def _start_fallback(self) -> bool:
        """Fallback: simple energy-based wake word detection"""
        try:
            import sounddevice as sd
            self._running = True
            self._thread = threading.Thread(target=self._fallback_loop, daemon=True)
            self._thread.start()
            logger.info("Fallback wake word engine started")
            return True
        except Exception as e:
            logger.exception("Fallback wake word failed: %s", e)
            return False

    def _fallback_loop(self) -> None:
        """Simple energy-based detection as fallback"""
        import sounddevice as sd
        import numpy as np

        sample_rate = 16000
        chunk_size = 1024
        energy_threshold = 0.02

        def callback(indata, frames, time_info, status):
            if not self._running:
                return
            audio_data = indata[:, 0].astype(np.float32)
            energy = np.sqrt(np.mean(audio_data**2))
            if energy > energy_threshold:
                if self._callback:
                    self._callback()

        with sd.InputStream(
            samplerate=sample_rate,
            blocksize=chunk_size,
            dtype="float32",
            channels=1,
            callback=callback,
        ):
            while self._running:
                time.sleep(0.1)

    def _audio_callback(self, indata, frames, time_info, status):
        if not self._running:
            return

        pcm = struct.unpack_from("h" * self._frame_length, indata)
        keyword_index = self._porcupine.process(pcm)

        if keyword_index >= 0:
            logger.info("Wake word detected: %s", self.wake_word)
            if self._callback:
                self._callback()

    def stop(self) -> None:
        self._running = False
        if self._audio_stream:
            self._audio_stream.stop()
            self._audio_stream.close()
            self._audio_stream = None
        if self._porcupine:
            self._porcupine.delete()
            self._porcupine = None
        if self._thread:
            self._thread.join(timeout=1.0)
            self._thread = None
        logger.info("Wake word engine stopped")