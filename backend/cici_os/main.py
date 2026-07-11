from __future__ import annotations

import asyncio
import logging
import os
import sys
import uuid
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from cici_os.config import settings
from cici_os.kernel import CiciKernel
from cici_os.events import Event, AgentResult
from cici_os.event_bus import EventBus
from cici_os.agent_manager import AgentManager
from cici_os.logging_config import setup_logging
from cici_os.security import SecurityManager
from cici_os.websocket_handler import WebSocketHandler, ConnectionManager

logger = logging.getLogger("cici.main")

kernel: CiciKernel | None = None
event_bus: EventBus | None = None
agent_manager: AgentManager | None = None
security_manager: SecurityManager | None = None
ws_handler: WebSocketHandler | None = None
manager = ConnectionManager()


@asynccontextmanager
async def lifespan(app: FastAPI):
    global kernel, event_bus, agent_manager, security_manager, ws_handler

    os.makedirs("logs", exist_ok=True)
    setup_logging()

    logger.info("Starting CICI OS Backend v%s", settings.app.version)

    security_manager = SecurityManager()
    kernel = CiciKernel()
    event_bus = EventBus()
    agent_manager = kernel.agents

    await kernel.initialize()

    ws_handler = WebSocketHandler(kernel, agent_manager)

    logger.info("CICI OS Backend fully initialized")
    yield

    logger.info("Shutting down CICI OS Backend")
    if kernel:
        await kernel.shutdown()


app = FastAPI(
    title="CICI OS Backend",
    description="Multi-agent AI assistant backend with event-driven architecture",
    version=settings.app.version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {
        "status": "online",
        "system": "CICI OS",
        "backend": "Python FastAPI",
        "version": settings.app.version,
        "agents": agent_manager.registered_agents() if agent_manager else [],
    }


@app.get("/api/status")
async def get_status():
    import psutil
    try:
        battery = psutil.sensors_battery()
        telemetry = {
            "cpu_load": psutil.cpu_percent(interval=None),
            "memory_usage": psutil.virtual_memory().percent,
            "battery": battery.percent if battery else None,
        }
    except Exception:
        telemetry = {"cpu_load": None, "memory_usage": None, "battery": None}

    return {
        "status": "fully_operational",
        "telemetry": telemetry,
        "agents": agent_manager.registered_agents() if agent_manager else [],
        "config": {"version": settings.app.version},
    }


@app.post("/api/settings")
async def update_settings(settings_data: dict):
    return {"status": "success", "updated_settings": settings_data}


@app.get("/api/security/api-keys/status")
async def get_api_key_status():
    if not security_manager:
        return {"has_gemini": False, "has_groq": False, "has_nvidia": False}

    return {
        "has_gemini": bool(security_manager.get_api_key("gemini")),
        "has_groq": bool(security_manager.get_api_key("groq")),
        "has_nvidia": bool(security_manager.get_api_key("nvidia")),
    }


@app.post("/api/security/api-keys")
async def set_api_key(provider: str, key: str):
    if not security_manager:
        return {"status": "error", "message": "Security manager not initialized"}

    valid_providers = {"gemini", "groq", "nvidia"}
    if provider not in valid_providers:
        return {"status": "error", "message": f"Invalid provider. Must be one of: {valid_providers}"}

    security_manager.set_api_key(provider, key)
    return {"status": "success", "provider": provider}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    if not ws_handler:
        await websocket.close(code=1011, reason="Handler not initialized")
        return

    client_id = str(uuid.uuid4())
    await manager.connect(websocket, client_id)

    try:
        await ws_handler.handle_connection(websocket, client_id)
    except WebSocketDisconnect:
        logger.info("Client %s disconnected normally", client_id)
    except Exception as e:
        logger.exception("WebSocket error for %s: %s", client_id, e)
    finally:
        manager.disconnect(client_id)


if __name__ == "__main__":
    os.makedirs("logs", exist_ok=True)

    port = int(os.getenv("CICI_BACKEND_PORT", str(settings.backend.port)))
    host = os.getenv("CICI_BACKEND_HOST", settings.backend.host)

    logger.info("Starting CICI OS Backend on %s:%d", host, port)
    uvicorn.run("main:app", host=host, port=port, reload=False)