from __future__ import annotations

import asyncio
import json
import logging
import time
import uuid
from typing import Any

from fastapi import WebSocket

from .agent_manager import AgentManager
from .config import settings
from .events import AgentResult, Event
from .kernel import CiciKernel
from .security import security_manager

logger = logging.getLogger("cici.websocket")


class ConnectionManager:
    def __init__(self) -> None:
        self.active_connections: dict[str, WebSocket] = {}
        self.connection_metadata: dict[str, dict] = {}
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket, client_id: str | None = None) -> str:
        await websocket.accept()
        cid = client_id or str(uuid.uuid4())
        async with self._lock:
            self.active_connections[cid] = websocket
            self.connection_metadata[cid] = {
                "connected_at": time.time(),
                "last_ping": time.time(),
            }
        logger.info("WebSocket connected: %s (total: %d)", cid, len(self.active_connections))
        return cid

    def disconnect(self, client_id: str) -> None:
        async with self._lock:
            self.active_connections.pop(client_id, None)
            self.connection_metadata.pop(client_id, None)
        logger.info("WebSocket disconnected: %s (remaining: %d)", client_id, len(self.active_connections))

    async def send_json(self, client_id: str, message: dict) -> bool:
        websocket = self.active_connections.get(client_id)
        if not websocket:
            return False
        try:
            await websocket.send_json(message)
            return True
        except Exception as e:
            logger.error("Error sending to %s: %s", client_id, e)
            return False

    async def broadcast(self, message: dict, exclude: str | None = None) -> None:
        for cid, ws in list(self.active_connections.items()):
            if cid != exclude:
                try:
                    await ws.send_json(message)
                except Exception:
                    pass

    def get_connection_count(self) -> int:
        return len(self.active_connections)


manager = ConnectionManager()


class WebSocketHandler:
    def __init__(self, kernel: CiciKernel, agent_manager: AgentManager) -> None:
        self.kernel = kernel
        self.agent_manager = agent_manager
        self._heartbeat_task: asyncio.Task | None = None

    async def handle_connection(self, websocket: WebSocket, client_id: str | None = None) -> None:
        cid = await manager.connect(websocket, client_id)
        try:
            await self._send_welcome(cid)

            if self._heartbeat_task is None or self._heartbeat_task.done():
                self._heartbeat_task = asyncio.create_task(self._heartbeat_loop())

            while True:
                data = await websocket.receive_text()
                await self._process_message(cid, data)

        except Exception as e:
            logger.exception("WebSocket error for %s: %s", cid, e)
            await self._send_error(cid, "INTERNAL_ERROR", str(e))
        finally:
            manager.disconnect(cid)

    async def _send_welcome(self, client_id: str) -> None:
        await manager.send_json(client_id, {
            "type": "system_status",
            "payload": {
                "connected": True,
                "message": "CICI OS Neural Bridge established successfully.",
                "version": settings.app.version,
                "agents": self.agent_manager.registered_agents(),
            },
            "requestId": str(uuid.uuid4()),
            "timestamp": time.time(),
        })

    async def _heartbeat_loop(self) -> None:
        while True:
            await asyncio.sleep(30)
            dead_connections = []
            for cid, meta in manager.connection_metadata.items():
                if time.time() - meta["last_ping"] > 60:
                    dead_connections.append(cid)
            for cid in dead_connections:
                ws = manager.active_connections.get(cid)
                if ws:
                    try:
                        await ws.close()
                    except Exception:
                        pass
                    manager.disconnect(cid)

    async def _process_message(self, client_id: str, raw_data: str) -> None:
        try:
            message = json.loads(raw_data)
        except json.JSONDecodeError:
            logger.warning("Invalid JSON from %s: %s", client_id, raw_data[:100])
            await self._send_error(client_id, "INVALID_JSON", "Message must be valid JSON")
            return

        msg_type = message.get("type")
        payload = message.get("payload", {})
        request_id = message.get("requestId", str(uuid.uuid4()))

        manager.connection_metadata[client_id]["last_ping"] = time.time()

        if msg_type == "ping":
            await manager.send_json(client_id, {
                "type": "pong",
                "payload": {},
                "requestId": request_id,
                "timestamp": time.time(),
            })
            return

        if msg_type == "text_input":
            await self._handle_text_input(client_id, payload, request_id)
        elif msg_type == "voice_input":
            await self._handle_voice_input(client_id, payload, request_id)
        elif msg_type == "camera_frame":
            await self._handle_camera_frame(client_id, payload, request_id)
        elif msg_type == "system_command":
            await self._handle_system_command(client_id, payload, request_id)
        elif msg_type == "interrupt":
            await self._handle_interrupt(client_id, payload, request_id)
        else:
            logger.warning("Unknown message type: %s", msg_type)
            await self._send_error(client_id, "UNKNOWN_TYPE", f"Unknown message type: {msg_type}")

    async def _handle_text_input(self, client_id: str, payload: dict, request_id: str) -> None:
        text = payload.get("text", "").strip()
        if not text:
            await self._send_error(client_id, "EMPTY_TEXT", "No text provided")
            return

        sanitized = security_manager.sanitize_input(text)
        is_safe, reason = security_manager.input_validator.is_safe(sanitized)
        if not is_safe:
            logger.warning("Blocked unsafe input from %s: %s", client_id, reason)
            await self._send_error(client_id, "UNSAFE_INPUT", reason)
            return

        await manager.send_json(client_id, {
            "type": "status",
            "payload": {"status": "processing", "message": f"Processing: '{sanitized}'"},
            "requestId": request_id,
            "timestamp": time.time(),
        })

        try:
            result = await self.kernel.handle_text_command(sanitized)

            if result.data.get("target_type") == "application":
                await manager.send_json(client_id, {
                    "type": "automation_event",
                    "payload": {
                        "action": "open_app",
                        "target": result.data.get("resolved_target"),
                        "status": "triggered",
                    },
                    "requestId": request_id,
                    "timestamp": time.time(),
                })
            elif result.data.get("target_type") == "website":
                await manager.send_json(client_id, {
                    "type": "automation_event",
                    "payload": {
                        "action": "open_web",
                        "target": result.data.get("resolved_target"),
                        "status": "triggered",
                    },
                    "requestId": request_id,
                    "timestamp": time.time(),
                })

            response_text = result.message or "Task completed."
            await manager.send_json(client_id, {
                "type": "speech_chunk",
                "payload": {
                    "text": response_text,
                    "isFinal": True,
                    "emotion": "neutral",
                    "speed": 1.0,
                },
                "requestId": request_id,
                "timestamp": time.time(),
            })

            await manager.send_json(client_id, {
                "type": "state_update",
                "payload": {
                    "state": "idle",
                    "metadata": {"pipeline_step": result.data.get("pipeline_step", "Kernel")},
                },
                "requestId": request_id,
                "timestamp": time.time(),
            })

        except Exception as e:
            logger.exception("Error processing text input: %s", e)
            await self._send_error(client_id, "PROCESSING_ERROR", str(e))

    async def _handle_voice_input(self, client_id: str, payload: dict, request_id: str) -> None:
        audio = payload.get("audio")
        text = payload.get("text")
        language = payload.get("language", "en-IN")

        if audio:
            logger.debug("Received audio chunk (%d bytes)", len(audio) if isinstance(audio, str) else 0)

        if text:
            await self._handle_text_input(client_id, {"text": text}, request_id)

    async def _handle_camera_frame(self, client_id: str, payload: dict, request_id: str) -> None:
        await manager.send_json(client_id, {
            "type": "vision_analytics",
            "payload": {
                "faces_detected": 0,
                "primary_user": "Unknown",
                "gaze_direction": "Unknown",
                "emotion_detected": "Unknown",
                "hand_gesture": "None",
            },
            "requestId": request_id,
            "timestamp": time.time(),
        })

    async def _handle_system_command(self, client_id: str, payload: dict, request_id: str) -> None:
        command = payload.get("command")
        args = payload.get("args", {})

        if not command:
            await self._send_error(client_id, "MISSING_COMMAND", "No command provided")
            return

        is_valid, reason = security_manager.validate_command(command, args)
        if not is_valid:
            await self._send_error(client_id, "COMMAND_REJECTED", reason)
            return

        await manager.send_json(client_id, {
            "type": "status",
            "payload": {"status": "executing", "command": command},
            "requestId": request_id,
            "timestamp": time.time(),
        })

        event = Event(
            type=f"system.{command}",
            source="websocket",
            target="router",
            payload=args,
            correlation_id=request_id,
        )
        result = await self.agent_manager.dispatch(event)

        await manager.send_json(client_id, {
            "type": "status",
            "payload": {
                "status": "completed" if result.success else "failed",
                "message": result.message,
            },
            "requestId": request_id,
            "timestamp": time.time(),
        })

    async def _handle_interrupt(self, client_id: str, payload: dict, request_id: str) -> None:
        logger.info("Interrupt received from %s", client_id)
        await manager.send_json(client_id, {
            "type": "status",
            "payload": {"status": "interrupted", "message": "Interrupted"},
            "requestId": request_id,
            "timestamp": time.time(),
        })

    async def _send_error(self, client_id: str, code: str, message: str) -> None:
        await manager.send_json(client_id, {
            "type": "error",
            "payload": {"code": code, "message": message, "recoverable": True},
            "requestId": str(uuid.uuid4()),
            "timestamp": time.time(),
        })