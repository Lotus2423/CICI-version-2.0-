from __future__ import annotations

import json
import logging
import os
from pathlib import Path
from typing import Any

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class AppConfig(BaseSettings):
    name: str = "CICI OS"
    version: str = "3.0.0"
    debug: bool = False


class BackendConfig(BaseSettings):
    host: str = "127.0.0.1"
    port: int = 8000
    ws_path: str = "/ws"


class VoiceConfig(BaseSettings):
    wake_word: str = "hey cici"
    vad_threshold: float = 0.5
    stt_model: str = "faster-whisper"
    tts_engine: str = "kokoro"
    language: str = "en-IN"


class MemoryConfig(BaseSettings):
    sqlite_path: str = "backend/memory.db"
    chroma_path: str = "backend/chroma_db"
    embedding_model: str = "all-MiniLM-L6-v2"


class VisionConfig(BaseSettings):
    camera_device: int = 0
    face_detection: bool = True
    hand_detection: bool = True
    gesture_detection: bool = True


class AutomationConfig(BaseSettings):
    enabled: bool = True
    pyautogui_failsafe: bool = True


class PluginsConfig(BaseSettings):
    enabled: bool = True
    directory: str = "plugins"


class SecurityConfig(BaseSettings):
    keyring_service: str = "cici-os"
    validate_commands: bool = True


class LoggingConfig(BaseSettings):
    level: str = "INFO"
    file: str = "logs/backend.log"
    max_size_mb: int = 10
    backup_count: int = 5
    format: str = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"


class Config(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        env_nested_delimiter="__",
        extra="ignore",
    )

    app: AppConfig = Field(default_factory=AppConfig)
    backend: BackendConfig = Field(default_factory=BackendConfig)
    voice: VoiceConfig = Field(default_factory=VoiceConfig)
    memory: MemoryConfig = Field(default_factory=MemoryConfig)
    vision: VisionConfig = Field(default_factory=VisionConfig)
    automation: AutomationConfig = Field(default_factory=AutomationConfig)
    plugins: PluginsConfig = Field(default_factory=PluginsConfig)
    security: SecurityConfig = Field(default_factory=SecurityConfig)
    logging: LoggingConfig = Field(default_factory=LoggingConfig)

    @classmethod
    def from_json(cls, path: str | Path) -> Config:
        with open(path) as f:
            data = json.load(f)
        return cls(**data)

    def get_log_path(self) -> Path:
        if os.path.isabs(self.logging.file):
            return Path(self.logging.file)
        return Path.cwd() / self.logging.file

    def get_sqlite_path(self) -> Path:
        if os.path.isabs(self.memory.sqlite_path):
            return Path(self.memory.sqlite_path)
        return Path.cwd() / self.memory.sqlite_path

    def get_chroma_path(self) -> Path:
        if os.path.isabs(self.memory.chroma_path):
            return Path(self.memory.chroma_path)
        return Path.cwd() / self.memory.chroma_path


settings = Config()

_config_instance: Config | None = None


def get_settings() -> Config:
    global _config_instance
    if _config_instance is None:
        config_path = Path.cwd() / "config" / "default.json"
        if config_path.exists():
            _config_instance = Config.from_json(config_path)
        else:
            _config_instance = Config()
    return _config_instance


def reload_settings() -> Config:
    global _config_instance
    _config_instance = None
    return get_settings()