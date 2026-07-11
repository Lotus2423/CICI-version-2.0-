import os
import numpy as np

class SpeechToTextEngine:
    def __init__(self, model_name: str = "base"):
        self.model_name = model_name
        self.whisper_model = None
        self.loaded = False
        print(f"🎙️ STT: Initializing Local Faster-Whisper Engine on model variant '{model_name}'...")

    def load_model(self):
        """
        Lazily loads Faster-Whisper to keep system startup lightning fast.
        """
        if self.loaded:
            return
        try:
            from faster_whisper import WhisperModel
            # Load small/base variant utilizing CPU/GPU thread optimizations
            self.whisper_model = WhisperModel(self.model_name, device="cpu", compute_type="int8")
            self.loaded = True
            print("🎙️ STT: Faster-Whisper binary loaded successfully. Active offline speech transcription.")
        except ImportError:
            print("⚠️ STT Warning: 'faster-whisper' package is not installed. Loading fallback simulated transcription engine.")
            self.loaded = False

    def transcribe_audio_chunk(self, audio_data: np.ndarray) -> str:
        """
        Transcribes standard raw float32 linear PCM audio frames.
        """
        if not self.loaded:
            self.load_model()

        if self.whisper_model:
            try:
                segments, info = self.whisper_model.transcribe(audio_data, beam_size=5)
                text = "".join([segment.text for segment in segments])
                return text.strip()
            except Exception as e:
                print(f"⚠️ Transcription failure: {e}")
                return ""
        else:
            # Fallback simulated triggers for offline/demo running
            return "[Simulated Voice Transcript]"
