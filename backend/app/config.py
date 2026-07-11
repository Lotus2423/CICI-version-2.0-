import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # API Credentials
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    CLAUDE_API_KEY: str = os.getenv("CLAUDE_API_KEY", "")

    # Storage Paths
    SQLITE_DB_PATH: str = "jarvis_memory.db"
    CHROMA_DB_DIR: str = "./chroma_db"

    # Hardware Configuration
    ARDUINO_PORT: str = os.getenv("ARDUINO_PORT", "COM3")
    ARDUINO_BAUD_RATE: int = 115200

    # Speech Models
    WHISPER_MODEL: str = "base"  # base, small, medium, large-v3
    TTS_PROVIDER: str = "kokoro"  # kokoro, piper, openai, elevenlabs

    # Vision Configuration
    CAMERA_INDEX: int = 0
    YOLO_MODEL_PATH: str = "yolov11n.pt"

    class Config:
        env_file = ".env"

settings = Settings()
