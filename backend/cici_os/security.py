from __future__ import annotations

import json
import logging
import re
import shlex
from pathlib import Path
from typing import Any

import keyring
from pydantic import BaseModel, Field

from .config import settings

logger = logging.getLogger("cici.security")

KEYRING_SERVICE = settings.security.keyring_service

ALLOWED_COMMANDS = {
    "open_app": {
        "chrome", "edge", "firefox", "vscode", "code", "notepad", "calculator",
        "calc", "cmd", "powershell", "taskmgr", "settings", "control", "explorer",
        "spotify", "discord", "terminal", "wt", "windows terminal",
    },
    "open_folder": {
        "downloads", "desktop", "documents", "pictures", "music", "videos",
    },
    "open_website": {
        "youtube", "google", "gmail", "github", "stackoverflow", "reddit",
        "twitter", "x.com", "linkedin", "netflix", "spotify", "discord", "slack", "notion", "figma",
    },
    "system": {
        "shutdown", "restart", "sleep", "lock", "volume", "brightness", "screenshot",
    },
}


class SecurityConfig(BaseModel):
    keyring_service: str = KEYRING_SERVICE
    validate_commands: bool = True
    allowed_commands: dict[str, set[str]] = Field(default_factory=lambda: ALLOWED_COMMANDS)


class SecurityManager:
    def __init__(self) -> None:
        self.config = SecurityConfig()

    def store_api_key(self, provider: str, key: str) -> bool:
        try:
            keyring.set_password(self.config.keyring_service, f"api_key_{provider}", key)
            logger.info("Stored API key for %s in keyring", provider)
            return True
        except Exception as e:
            logger.exception("Failed to store API key for %s: %s", provider, e)
            return False

    def get_api_key(self, provider: str) -> str | None:
        try:
            key = keyring.get_password(self.config.keyring_service, f"api_key_{provider}")
            if key:
                logger.debug("Retrieved API key for %s from keyring", provider)
            return key
        except Exception as e:
            logger.exception("Failed to retrieve API key for %s: %s", provider, e)
            return None

    def delete_api_key(self, provider: str) -> bool:
        try:
            keyring.delete_password(self.config.keyring_service, f"api_key_{provider}")
            logger.info("Deleted API key for %s from keyring", provider)
            return True
        except keyring.errors.PasswordDeleteError:
            logger.warning("API key for %s not found in keyring", provider)
            return False
        except Exception as e:
            logger.exception("Failed to delete API key for %s: %s", provider, e)
            return False

    def list_stored_keys(self) -> list[str]:
        providers = ["gemini", "groq", "nvidia", "openai", "anthropic"]
        stored = []
        for provider in providers:
            if self.get_api_key(provider):
                stored.append(provider)
        return stored

    def validate_command(self, command: str, args: dict[str, Any]) -> tuple[bool, str]:
        if not self.config.validate_commands:
            return True, "Validation disabled"

        cmd_type = args.get("type")
        target = args.get("target", "").lower().strip()

        if cmd_type not in self.config.allowed_commands:
            return False, f"Unknown command type: {cmd_type}"

        allowed = self.config.allowed_commands[cmd_type]
        if not any(allowed_item in target for allowed_item in allowed):
            return False, f"Target '{target}' not in allowed list for {cmd_type}"

        if any(dangerous in command.lower() for dangerous in ["rm -rf", "format", "del /f", ">nul 2>&1"]):
            return False, "Potentially dangerous command detected"

        return True, "Command validated"

    def sanitize_input(self, text: str, max_length: int = 5000) -> str:
        text = text.strip()
        if len(text) > max_length:
            text = text[:max_length]
        text = re.sub(r"[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f]", "", text)
        return text

    def validate_path(self, path: str, allowed_roots: list[str] | None = None) -> bool:
        try:
            p = Path(path).resolve()
            if allowed_roots:
                return any(str(p).startswith(root) for root in allowed_roots)
            return True
        except Exception:
            return False


class InputValidator:
    DANGEROUS_PATTERNS = [
        r"(?i)(rm\s+-rf|format\s+c:|del\s+/f|shutdown\s+/s)",
        r"(?i)(exec\s*\(|eval\s*\(|__import__|subprocess\.|os\.system)",
        r"(?i)(curl\s+|wget\s+|powershell\s+-c|cmd\s+/c)",
        r"[;&|`$\\]",
    ]

    @classmethod
    def is_safe(cls, text: str) -> tuple[bool, str]:
        for pattern in cls.DANGEROUS_PATTERNS:
            if re.search(pattern, text):
                return False, f"Blocked dangerous pattern: {pattern}"
        return True, "Input validated"

    @classmethod
    def sanitize_for_shell(cls, text: str) -> str:
        return shlex.quote(text)


security_manager = SecurityManager()
input_validator = InputValidator()