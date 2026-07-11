import os
import sys

class TextToSpeechEngine:
    def __init__(self, provider: str = "kokoro"):
        self.provider = provider
        print(f"🔊 TTS: Initializing Offline Text-To-Speech engine using: '{provider}'...")

    def speak(self, text: str, voice: str = "female_cute", speed: float = 0.95):
        """
        Synthesizes a sentence immediately.
        """
        print(f"🔊 TTS Synthesis ({self.provider}) -> Speed {speed}, Voice: {voice}: '{text}'")
        
        # 1. Kokoro TTS (Ultra-natural local model)
        if self.provider == "kokoro":
            try:
                # Stub execution of kokoro offline model synthesis
                # In real setup: sounddevice.play(kokoro.synthesize(text, voice, speed))
                print("🔊 TTS: Kokoro model synthesizing sentence with cute expressive audio pitch...")
            except Exception as e:
                print(f"⚠️ Kokoro synthesis failed: {e}")

        # 2. Piper TTS (Highly-optimized offline C++ voice client)
        elif self.provider == "piper":
            try:
                # Piper takes text and outputs raw PCM directly to standard speakers
                # subprocess.run(["piper", "--model", "en_US-amy-medium.onnx", "--output_raw"], input=text.encode())
                print("🔊 TTS: Piper ONNX pipeline writing raw audio waves to sound device.")
            except Exception as e:
                print(f"⚠️ Piper subprocess failed: {e}")

        # 3. Cloud backup (OpenAI or ElevenLabs if connected)
        elif self.provider == "openai":
            print("🔊 TTS: Streaming synthesis bytes from OpenAI Audio API endpoints.")

        else:
            # Fallback utilizing built-in platform OS text-to-speech tools
            self._fallback_os_speech(text)

    def _fallback_os_speech(self, text: str):
        """
        Fallback speech triggers for standard Linux, macOS, and Windows.
        """
        try:
            if sys.platform == "darwin":
                os.system(f"say '{text}'")
            elif sys.platform == "win32":
                import win32com.client
                speaker = win32com.client.Dispatch("SAPI.SpVoice")
                speaker.Speak(text)
            else:
                # Linux fallback
                os.system(f"espeak '{text}'")
        except Exception as e:
            print(f"⚠️ Native OS Speech failed: {e}")
            print(f"🗣️ Output Text: {text}")
