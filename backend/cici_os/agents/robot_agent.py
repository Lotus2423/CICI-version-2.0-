from __future__ import annotations

import asyncio
import logging
import serial
import serial.tools.list_ports
from typing import Any

from .base import BaseAgent
from ..events import AgentResult, Event


class RobotAgent(BaseAgent):
    """ESP32/Arduino serial control agent for robot head/hardware."""

    event_types = (
        "robot.connect",
        "robot.disconnect",
        "robot.command",
        "robot.status",
        "robot.list_ports",
        "robot.eyes",
        "robot.head",
        "robot.servo",
    )

    def __init__(self) -> None:
        super().__init__("robot")
        self._serial: serial.Serial | None = None
        self._port = None
        self._baudrate = 115200
        self._connected = False

    async def handle(self, event: Event) -> AgentResult:
        action = event.type.replace("robot.", "")

        if action == "connect":
            return await self._connect(event)
        elif action == "disconnect":
            return await self._disconnect()
        elif action == "command":
            return await self._send_command(event)
        elif action == "status":
            return self._status()
        elif action == "list_ports":
            return self._list_ports()
        elif action in ("eyes", "head", "servo"):
            return await self._control_servo(action, event)

        return AgentResult(False, f"Unknown robot action: {action}")

    async def _connect(self, event: Event) -> AgentResult:
        if self._connected:
            return AgentResult(True, f"Already connected to {self._port}")

        port = str(event.payload.get("port", "")).strip()
        if not port:
            return AgentResult(False, "Port required. Use 'robot.list_ports' to see available ports.")

        try:
            self._serial = serial.Serial(port, self._baudrate, timeout=1)
            await asyncio.sleep(2)  # Arduino reset
            self._serial.reset_input_buffer()
            self._connected = True
            self._port = port
            self._logger.info("Connected to robot on %s", port)
            return AgentResult(True, f"Connected to robot on {port}", data={"port": port})
        except Exception as e:
            self._logger.exception("Failed to connect to robot")
            return AgentResult(False, f"Connection failed: {e}")

    async def _disconnect(self) -> AgentResult:
        if self._serial and self._serial.is_open:
            self._serial.close()
        self._connected = False
        port = self._port
        self._port = None
        self._serial = None
        return AgentResult(True, f"Disconnected from {port}")

    async def _send_command(self, event: Event) -> AgentResult:
        if not self._connected or not self._serial:
            return AgentResult(False, "Not connected. Use 'robot.connect' first.")

        command = str(event.payload.get("command", "")).strip()
        if not command:
            return AgentResult(False, "Command required")

        try:
            self._serial.write(f"{command}\n".encode())
            await asyncio.sleep(0.1)
            response = self._serial.readline().decode().strip()
            return AgentResult(True, f"Command sent: {command}", data={"command": command, "response": response})
        except Exception as e:
            return AgentResult(False, f"Command failed: {e}")

    def _status(self) -> AgentResult:
        return AgentResult(
            True,
            f"Robot: {'Connected' if self._connected else 'Disconnected'}" + (f" on {self._port}" if self._port else ""),
            data={"connected": self._connected, "port": self._port},
        )

    def _list_ports(self) -> AgentResult:
        ports = [
            {"device": p.device, "description": p.description, "hwid": p.hwid}
            for p in serial.tools.list_ports.comports()
        ]
        return AgentResult(True, f"Found {len(ports)} serial ports", data={"ports": ports})

    async def _control_servo(self, servo_type: str, event: Event) -> AgentResult:
        if not self._connected:
            return AgentResult(False, "Not connected")

        angle = int(str(event.payload.get("angle", "90")).strip() or 90)
        angle = max(0, min(180, angle))

        servo_map = {"eyes": "E", "head": "H", "servo": "S"}
        cmd = f"{servo_map.get(servo_type, 'S')}{angle}"

        return await self._send_command(Event(type="robot.command", payload={"command": cmd}))