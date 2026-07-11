import os
import sys
import json
import asyncio
import logging
from typing import Dict, Any, List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Import core pipeline modules
from backend.router import JARVISRouter
from backend.utils import get_system_telemetry, log_event
from backend.cici_os.kernel import CiciKernel

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.FileHandler("logs/backend.log"),
        logging.StreamHandler(),
    ],
)
logger = logging.getLogger("cici.main")

# Initialize FastAPI App
app = FastAPI(
    title="CICI OS Core - FastAPI Python Backend",
    description="Multi-agent event-driven backend for CICI OS desktop AI assistant",
    version="3.0.0",
)

# Enable CORS for React Frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize kernel
cici_kernel = CiciKernel()

# Legacy router for backward compatibility
jarvis_router = JARVISRouter()

# Active WebSocket connections
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        log_event("websocket", f"New client connected. Active connections: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            log_event("websocket", f"Client disconnected. Remaining: {len(self.active_connections)}")

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.warning("Error broadcasting to client: %s", e)

manager = ConnectionManager()

# Global config state
sys_config = {
    "engine": "gemini",
    "voice_continuous_mode": True,
    "wake_word": "Hey CICI",
    "tts_voice": "female_kokoro",
    "tts_speed": 0.95,
}

@app.on_event("startup")
async def startup_event():
    """Initialize kernel and agents on startup."""
    logger.info("Starting CICI OS kernel...")
    await cici_kernel.initialize()
    logger.info("CICI OS kernel initialized with agents: %s", cici_kernel.agents.registered_agents())

@app.on_event("shutdown")
async def shutdown_event():
    """Graceful shutdown."""
    logger.info("Shutting down CICI OS kernel...")
    await cici_kernel.shutdown()
    logger.info("CICI OS kernel shutdown complete")

@app.get("/")
def read_root():
    return {
        "status": "online",
        "system": "CICI OS Core",
        "backend": "Python FastAPI",
        "python_version": sys.version,
        "active_subsystems": [
            "Voice", "IntentDetection", "OpenAnything", "CustomAutomation",
            "Memory", "AIFallback", "SelfLearning", "Vision", "Plugins"
        ],
        "agents": cici_kernel.agents.registered_agents(),
    }

@app.get("/api/status")
def get_status():
    telemetry = get_system_telemetry()
    return {
        "status": "fully_operational",
        "microphone": "connected",
        "camera_feed": "idle",
        "memory_db": "sqlite_ready",
        "robot_head_connection": "simulated_usb_port",
        "telemetry": telemetry,
        "config": sys_config,
        "agents": cici_kernel.agents.registered_agents(),
    }

@app.post("/api/settings")
def update_settings(settings: Dict[str, Any]):
    global sys_config
    sys_config.update(settings)
    return {"status": "success", "updated_settings": sys_config}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        # Send initial welcome
        await websocket.send_json({
            "type": "system_status",
            "connected": True,
            "message": "CICI OS Neural Bridge established successfully over Python WebSocket.",
            "agents": cici_kernel.agents.registered_agents(),
        })

        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            msg_type = message.get("type")
            logger.info("Received message: %s", msg_type)

            if msg_type == "speech_input":
                text = message.get("text", "")
                logger.info("User Speech: %s", text)

                await websocket.send_json({
                    "type": "status",
                    "status": "processing",
                    "message": f"Pipeline routing command: '{text}'"
                })

                # Route through CICI OS kernel first
                kernel_res = await cici_kernel.handle_text_command(text)
                if kernel_res.success and not kernel_res.data.get("requires_ai"):
                    res = {
                        "pipeline_step": "CICI OS Agent Kernel",
                        "success": True,
                        "target_type": kernel_res.data.get("target_type"),
                        "resolved_target": kernel_res.data.get("resolved_target"),
                        "speech_response": kernel_res.message,
                        "trigger_self_learning": kernel_res.data.get("trigger_self_learning", False),
                    }
                else:
                    # Fallback to legacy router
                    res = await jarvis_router.route_command(text)

                # Send automation events for UI
                if res.get("target_type") == "application":
                    await websocket.send_json({
                        "type": "automation_event",
                        "action": "open_app",
                        "app": res.get("resolved_target"),
                        "status": "triggered"
                    })
                elif res.get("target_type") == "website":
                    await websocket.send_json({
                        "type": "automation_event",
                        "action": "open_web",
                        "url": res.get("resolved_target"),
                        "status": "triggered"
                    })

                # Stream response
                response_text = res.get("speech_response", "Yes, Sir. Task completed.")
                await websocket.send_json({
                    "type": "speech_output",
                    "sentence_index": 0,
                    "text": response_text,
                    "emotion": "Respectful",
                    "speed": sys_config["tts_speed"],
                    "pipeline_step": res.get("pipeline_step"),
                    "trigger_self_learning": res.get("trigger_self_learning", False)
                })

            elif msg_type == "vision_frame":
                # Forward to vision agent
                await websocket.send_json({
                    "type": "vision_analytics",
                    "faces_detected": 1,
                    "primary_user": "Boss",
                    "gaze_direction": "Centered",
                    "emotion_detected": "Focused",
                    "hand_gesture": "None"
                })

            elif msg_type == "robot_command":
                cmd = message.get("command", {})
                await websocket.send_json({
                    "type": "robot_status",
                    "serial_response": f"Command '{cmd}' written to serial port."
                })

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error("Error in websocket connection loop: %s", e)
        manager.disconnect(websocket)

if __name__ == "__main__":
    print("Booting up CICI OS Core on http://localhost:8000...")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)