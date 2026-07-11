from __future__ import annotations

import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Literal


WSMessageType = Literal[
    "voice_input",
    "text_input",
    "camera_frame",
    "system_command",
    "interrupt",
    "ping",
    "pong",
]

WSResponseType = Literal[
    "state_update",
    "speech_chunk",
    "speech_start",
    "speech_end",
    "emotion_update",
    "automation_event",
    "error",
    "telemetry",
    "system_status",
    "status",
    "vision_analytics",
    "robot_status",
]


@dataclass(slots=True)
class WSCommand:
    type: WSMessageType
    payload: dict[str, Any] = field(default_factory=dict)
    request_id: str = field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: float = field(default_factory=time.time)


@dataclass(slots=True)
class WSResponse:
    type: WSResponseType
    payload: dict[str, Any] = field(default_factory=dict)
    request_id: str = ""
    timestamp: float = field(default_factory=time.time)


@dataclass(slots=True)
class VoiceInputPayload:
    audio: bytes | None = None
    text: str | None = None
    language: str = "en-IN"


@dataclass(slots=True)
class TextInputPayload:
    text: str
    memory_context: str | None = None


@dataclass(slots=True)
class SystemCommandPayload:
    command: str
    args: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class SpeechChunkPayload:
    text: str
    is_final: bool = False
    emotion: str | None = None
    speed: float | None = None


@dataclass(slots=True)
class StateUpdatePayload:
    state: Literal["idle", "listening", "thinking", "speaking", "sleep", "error"]
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class AutomationEventPayload:
    action: Literal["open_app", "open_web", "macro", "system"]
    target: str
    status: Literal["triggered", "completed", "failed"]
    details: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class TelemetryPayload:
    cpu: float
    memory: float
    battery: float | None = None
    network: float | None = None


@dataclass(slots=True)
class ErrorPayload:
    code: str
    message: str
    recoverable: bool = True


@dataclass(slots=True)
class VisionAnalyticsPayload:
    faces_detected: int
    primary_user: str | None = None
    gaze_direction: str | None = None
    emotion_detected: str | None = None
    hand_gesture: str | None = None


@dataclass(slots=True)
class SystemStatusPayload:
    connected: bool
    message: str
    version: str | None = None
    agents: list[str] | None = None


def create_response(
    response_type: WSResponseType,
    payload: dict[str, Any],
    request_id: str = "",
) -> WSResponse:
    return WSResponse(type=response_type, payload=payload, request_id=request_id)