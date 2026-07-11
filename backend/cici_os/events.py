from __future__ import annotations

import time
import uuid
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from typing import Any, Literal


WSCommandType = Literal[
    "voice_input",
    "text_input",
    "camera_frame",
    "system_command",
    "interrupt",
    "speech_input",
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
class Event:
    type: str
    source: str
    target: str
    payload: dict[str, Any] = field(default_factory=dict)
    correlation_id: str = field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: float = field(default_factory=time.time)


EventHandler = Callable[[Event], Awaitable[None]]


@dataclass(slots=True)
class AgentResult:
    success: bool
    message: str
    event: Event | None = None
    data: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class WSCommand:
    type: WSCommandType
    payload: dict[str, Any]
    request_id: str = ""


@dataclass(slots=True)
class WSResponse:
    type: WSResponseType
    payload: dict[str, Any]
    request_id: str = ""