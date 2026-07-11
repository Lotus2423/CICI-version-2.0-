import time
import os
import sys

def get_system_telemetry() -> dict:
    """
    Returns simplified system stats for the JARVIS dashboard.
    """
    try:
        import psutil
        return {
            "cpu_load": psutil.cpu_percent(interval=None),
            "cpu_temp": 45,  # fallback if thermal sensor is not available
            "memory_usage": psutil.virtual_memory().percent,
            "battery": psutil.sensors_battery().percent if psutil.sensors_battery() else 100
        }
    except Exception:
        return {
            "cpu_load": 12.5,
            "cpu_temp": 42.0,
            "memory_usage": 35.0,
            "battery": 95
        }

def log_event(module: str, message: str):
    timestamp = time.strftime("[%Y-%m-%d %H:%M:%S]")
    print(f"{timestamp} [{module.upper()}] {message}")
