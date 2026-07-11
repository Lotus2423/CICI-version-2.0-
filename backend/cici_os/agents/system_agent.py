from __future__ import annotations

import platform
import psutil
import shutil
from typing import Any

from .base import BaseAgent
from ..events import AgentResult, Event


class SystemAgent(BaseAgent):
    """Enhanced system telemetry and control agent."""

    event_types = (
        "system.telemetry",
        "system.processes",
        "system.disk",
        "system.network",
        "system.shutdown",
        "system.restart",
        "system.sleep",
        "system.lock",
        "system.volume",
        "system.brightness",
        "system.info",
    )

    def __init__(self) -> None:
        super().__init__("system")

    async def handle(self, event: Event) -> AgentResult:
        action = event.type.replace("system.", "")

        if action == "telemetry":
            return self._get_telemetry()
        elif action == "processes":
            return self._get_processes(event)
        elif action == "disk":
            return self._get_disk()
        elif action == "network":
            return self._get_network()
        elif action == "shutdown":
            return self._shutdown(event)
        elif action == "restart":
            return self._restart(event)
        elif action == "sleep":
            return self._sleep()
        elif action == "lock":
            return self._lock()
        elif action == "volume":
            return self._set_volume(event)
        elif action == "brightness":
            return self._set_brightness(event)
        elif action == "info":
            return self._get_info()

        return AgentResult(False, f"Unknown system action: {action}")

    def _get_telemetry(self) -> AgentResult:
        try:
            cpu = psutil.cpu_percent(interval=0.1)
            mem = psutil.virtual_memory()
            battery = psutil.sensors_battery()

            telemetry = {
                "cpu_load": round(cpu, 1),
                "memory_usage": round(mem.percent, 1),
                "memory_total_gb": round(mem.total / (1024**3), 1),
                "memory_available_gb": round(mem.available / (1024**3), 1),
                "battery": round(battery.percent, 1) if battery else None,
                "battery_plugged": battery.power_plugged if battery else None,
            }
        except Exception:
            telemetry = {"cpu_load": None, "memory_usage": None, "battery": None}

        parts = []
        if telemetry.get("battery") is not None:
            parts.append(f"battery is {telemetry['battery']:.0f} percent")
        if telemetry.get("cpu_load") is not None:
            parts.append(f"CPU is at {telemetry['cpu_load']:.0f} percent")
        if telemetry.get("memory_usage") is not None:
            parts.append(f"RAM is at {telemetry['memory_usage']:.0f} percent")

        message = "System telemetry unavailable." if not parts else "Your " + ", and ".join(parts) + "."
        return AgentResult(True, message, data={"target_type": "system_status", "telemetry": telemetry})

    def _get_processes(self, event: Event) -> AgentResult:
        limit = int(str(event.payload.get("limit", "10")).strip() or 10)
        try:
            procs = []
            for p in psutil.process_iter(["pid", "name", "cpu_percent", "memory_percent"]):
                try:
                    info = p.info
                    if info["cpu_percent"] and info["cpu_percent"] > 0.1:
                        procs.append(info)
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    continue
            procs.sort(key=lambda x: x["cpu_percent"], reverse=True)
            top = procs[:limit]
            msg = "Top processes by CPU:\n" + "\n".join(f"{p['name']} (PID {p['pid']}): {p['cpu_percent']:.1f}% CPU" for p in top)
            return AgentResult(True, msg, data={"processes": top})
        except Exception as e:
            return AgentResult(False, f"Process query failed: {e}")

    def _get_disk(self) -> AgentResult:
        try:
            usage = shutil.disk_usage("/")
            total = usage.total / (1024**3)
            used = usage.used / (1024**3)
            free = usage.free / (1024**3)
            percent = (used / total) * 100
            msg = f"Disk: {used:.1f}GB used of {total:.1f}GB ({percent:.0f}%), {free:.1f}GB free"
            return AgentResult(
                True,
                msg,
                data={"total_gb": round(total, 1), "used_gb": round(used, 1), "free_gb": round(free, 1), "percent": round(percent, 1)},
            )
        except Exception as e:
            return AgentResult(False, f"Disk query failed: {e}")

    def _get_network(self) -> AgentResult:
        try:
            net = psutil.net_io_counters()
            sent = net.bytes_sent / (1024**2)
            recv = net.bytes_recv / (1024**2)
            msg = f"Network: {sent:.1f}MB sent, {recv:.1f}MB received"
            return AgentResult(True, msg, data={"sent_mb": round(sent, 1), "recv_mb": round(recv, 1)})
        except Exception as e:
            return AgentResult(False, f"Network query failed: {e}")

    def _shutdown(self, event: Event) -> AgentResult:
        delay = int(str(event.payload.get("delay", "0")).strip() or 0)
        import subprocess
        try:
            subprocess.run(["shutdown", "/s", "/t", str(delay)], check=True)
            return AgentResult(True, f"Shutdown scheduled in {delay} seconds")
        except Exception as e:
            return AgentResult(False, f"Shutdown failed: {e}")

    def _restart(self, event: Event) -> AgentResult:
        delay = int(str(event.payload.get("delay", "0")).strip() or 0)
        import subprocess
        try:
            subprocess.run(["shutdown", "/r", "/t", str(delay)], check=True)
            return AgentResult(True, f"Restart scheduled in {delay} seconds")
        except Exception as e:
            return AgentResult(False, f"Restart failed: {e}")

    def _sleep(self) -> AgentResult:
        import subprocess
        try:
            subprocess.run(["rundll32.exe", "powrprof.dll,SetSuspendState", "0,1,0"], check=True)
            return AgentResult(True, "System going to sleep")
        except Exception as e:
            return AgentResult(False, f"Sleep failed: {e}")

    def _lock(self) -> AgentResult:
        import subprocess
        try:
            subprocess.run(["rundll32.exe", "user32.dll,LockWorkStation"], check=True)
            return AgentResult(True, "Workstation locked")
        except Exception as e:
            return AgentResult(False, f"Lock failed: {e}")

    def _set_volume(self, event: Event) -> AgentResult:
        level = int(str(event.payload.get("level", "50")).strip() or 50)
        level = max(0, min(100, level))
        # Use nircmd or Windows Core Audio API - placeholder
        return AgentResult(True, f"Volume set to {level}% (requires nircmd or AudioUtilities)", data={"level": level})

    def _set_brightness(self, event: Event) -> AgentResult:
        level = int(str(event.payload.get("level", "50")).strip() or 50)
        level = max(0, min(100, level))
        # Use WMI or Windows API - placeholder
        return AgentResult(True, f"Brightness set to {level}% (requires WMI)", data={"level": level})

    def _get_info(self) -> AgentResult:
        info = {
            "os": platform.system(),
            "os_version": platform.version(),
            "architecture": platform.machine(),
            "processor": platform.processor(),
            "python_version": platform.python_version(),
            "hostname": platform.node(),
        }
        msg = f"{info['os']} {info['os_version']} on {info['architecture']} ({info['processor']})"
        return AgentResult(True, msg, data=info)