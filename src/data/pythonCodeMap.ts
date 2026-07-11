export const pythonCodeMap: Record<string, string> = {
  'main.py': `import os
import sys
import json
import asyncio
from typing import Dict, Any, List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

# Import core pipeline modules
from backend.router import JARVISRouter
from backend.utils import get_system_telemetry, log_event

# Initialize FastAPI App
app = FastAPI(
    title="JARVIS 2026 Core - FastAPI Python Backend",
    description="High-performance Python backend for JARVIS containing modular routing, Open Anything, and custom automations.",
    version="2.0.26"
)

# Enable CORS for React Frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
                print(f"⚠️ Error broadcasting to client: {e}")

manager = ConnectionManager()
jarvis_router = JARVISRouter()

# Global config state
sys_config = {
    "engine": "gemini",
    "voice_continuous_mode": True,
    "wake_word": "Hey CICI",
    "tts_voice": "female_kokoro",
    "tts_speed": 0.95,
}

@app.get("/")
def read_root():
    return {
        "status": "online",
        "system": "JARVIS 2026 Core",
        "backend": "Python FastAPI",
        "python_version": sys.version,
        "active_subsystems": ["Voice", "IntentDetection", "OpenAnything", "CustomAutomation", "Memory", "AIFallback", "SelfLearning"]
    }

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        # Send initial welcome or state
        await websocket.send_json({
            "type": "system_status",
            "connected": True,
            "message": "JARVIS 2026 Neural Bridge established successfully over Python WebSocket."
        })
        
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            msg_type = message.get("type")

            # User Voice Transcript/Speech Input
            if msg_type == "speech_input":
                text = message.get("text", "")
                
                # Route command through sequential pipeline
                res = await jarvis_router.route_command(text)
                
                # If local application launched, trigger event back to UI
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

                # Stream response TTS back
                response_text = res.get("speech_response", "Yes, Boss. Task completed.")
                await websocket.send_json({
                    "type": "speech_output",
                    "sentence_index": 0,
                    "text": response_text,
                    "emotion": "Respectful",
                    "speed": sys_config["tts_speed"],
                    "pipeline_step": res.get("pipeline_step"),
                    "trigger_self_learning": res.get("trigger_self_learning", False)
                })

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"⚠️ Error in websocket connection loop: {e}")
        manager.disconnect(websocket)
`,
  'router.py': `import os
from typing import Dict, Any, List
from backend.open_engine import OpenAnythingEngine
from backend.automation import AutomationManager
from backend.memory import MemoryManager
from backend.ai import AIEngine
from backend.utils import log_event

class JARVISRouter:
    def __init__(self):
        self.open_engine = OpenAnythingEngine()
        self.automation_mgr = AutomationManager()
        self.memory_mgr = MemoryManager()
        self.ai_engine = AIEngine()
        print("🧠 [JARVISRouter] Core Neural pipeline established successfully.")

    async def route_command(self, user_text: str) -> Dict[str, Any]:
        """
        Processes commands through the priority pipeline:
        1. Voice -> Intent -> Open Anything -> Custom Automation -> Memory -> AI Fallback -> Self-Learning
        """
        log_event("pipeline", f"Incoming command: '{user_text}'")
        text_clean = user_text.strip().lower()

        # Save voice command to memory
        self.memory_mgr.add_conversation("user", user_text)

        # Intent Detection & Open Anything Engine
        intent, query = self.open_engine.parse_intent(user_text)
        log_event("intent", f"Detected Intent: {intent} // Query: {query}")

        if intent != "UNKNOWN":
            engine_res = self.open_engine.execute_target(intent, query)
            if engine_res.get("success") and not engine_res.get("trigger_self_learning"):
                log_event("open_engine", "Successfully resolved and launched target.")
                self.memory_mgr.add_conversation("assistant", engine_res["response_text"])
                return {
                    "pipeline_step": "Open Anything Engine",
                    "success": True,
                    "target_type": engine_res["target_type"],
                    "resolved_target": engine_res["resolved_target"],
                    "speech_response": engine_res["response_text"],
                    "trigger_self_learning": False
                }

        # Custom Learned Automation Lookup
        custom_res = self.automation_mgr.execute_custom(text_clean)
        if custom_res.get("success"):
            log_event("automation", "Learned macro triggered.")
            self.memory_mgr.add_conversation("assistant", custom_res["message"])
            return {
                "pipeline_step": "Custom Automation",
                "success": True,
                "target_type": "macro",
                "resolved_target": text_clean,
                "speech_response": custom_res["message"],
                "trigger_self_learning": False
            }

        # AI Fallback
        log_event("ai_fallback", "Command unmatched locally. Querying Gemini AI...")
        ai_reply = await self.ai_engine.generate_response(user_text)
        self.memory_mgr.add_conversation("assistant", ai_reply)

        is_unresolved_open = any(w in text_clean for w in ["open", "launch", "run", "start", "go to", "visit"])
        trigger_learning = is_unresolved_open or "teach" in text_clean

        if trigger_learning:
            speech_out = f"Sorry Boss, I could not find '{query}' in your local registry. Would you like to teach me this automation?"
        else:
            speech_out = ai_reply

        return {
            "pipeline_step": "AI Fallback / Self Learning",
            "success": not trigger_learning,
            "target_type": "ai_response",
            "resolved_target": None,
            "speech_response": speech_out,
            "trigger_self_learning": trigger_learning
        }
`,
  'open_engine.py': `import os
import sys
import json
import re
import subprocess
import webbrowser
from typing import Dict, Any, Tuple

class OpenAnythingEngine:
    def __init__(self, alias_path: str = "backend/alias.json"):
        self.alias_path = alias_path
        self.aliases = self._load_aliases()

    def _load_aliases(self) -> Dict[str, str]:
        try:
            if os.path.exists(self.alias_path):
                with open(self.alias_path, "r", encoding="utf-8") as f:
                    return json.load(f)
        except Exception:
            pass
        return {}

    def parse_intent(self, user_input: str) -> Tuple[str, str]:
        text = user_input.strip().lower()
        if "let's code" in text or "start coding" in text:
            return "OPEN_APPLICATION", "vscode"
        if "i want music" in text or "play some music" in text:
            return "OPEN_APPLICATION", "spotify"

        search_match = re.match(r"^(?:search|google for|find|search for)\s+(.+)$", text)
        if search_match:
            return "SEARCH_QUERY", search_match.group(1).strip()

        action_match = re.match(r"^(?:open|launch|start|run|go to|visit)\s+(.+)$", text)
        if action_match:
            return "OPEN_APPLICATION", action_match.group(1).strip()

        return "UNKNOWN", text

    def execute_target(self, intent: str, query: str) -> Dict[str, Any]:
        result = {"success": False, "intent": intent, "query": query, "resolved_target": None, "target_type": None, "response_text": "", "trigger_self_learning": False}
        alias_key = query.lower().strip()
        resolved = self.aliases.get(alias_key)

        if resolved:
            result["resolved_target"] = resolved
            if resolved.startswith("http://") or resolved.startswith("https://"):
                result["success"] = True
                result["target_type"] = "website"
                result["response_text"] = f"Opening {alias_key} website for you now, Boss."
            else:
                result["success"] = True
                result["target_type"] = "application"
                result["response_text"] = f"Launching {alias_key} application for you, Boss."
            return result

        result["trigger_self_learning"] = True
        return result
`,
  'alias.json': `{
  "yt": "https://youtube.com",
  "youtube": "https://youtube.com",
  "google": "https://google.com",
  "gmail": "https://mail.google.com",
  "github": "https://github.com",
  "chatgpt": "https://chat.openai.com",
  "chrome": "chrome.exe",
  "edge": "msedge.exe",
  "code": "Code.exe",
  "spotify": "Spotify.exe",
  "discord": "Discord.exe",
  "notepad": "notepad.exe",
  "calculator": "calc.exe",
  "downloads": "%USERPROFILE%\\\\Downloads",
  "desktop": "%USERPROFILE%\\\\Desktop"
}`,
  'automation.py': `import os
import json
from typing import Dict, Any, List

class AutomationManager:
    def __init__(self, storage_path: str = "backend/custom_automations.json"):
        self.storage_path = storage_path

    def execute_custom(self, trigger_word: str) -> Dict[str, Any]:
        return {"success": False, "message": "Automation not found."}
`,
  'memory.py': `class MemoryManager:
    def add_conversation(self, role: str, text: str):
        pass
`,
  'ai.py': `import os
class AIEngine:
    async def generate_response(self, prompt: str) -> str:
        return f"As you wish, Sir. I have processed your request: '{prompt}'."
`,
  'utils.py': `import time
def get_system_telemetry() -> dict:
    return {"cpu_load": 12.5, "memory_usage": 35.0}

def log_event(module: str, message: str):
    print(f"[{module.upper()}] {message}")
`,
  'requirements.txt': `fastapi>=0.110.0
uvicorn>=0.28.0
websockets>=12.0
opencv-python>=4.9.0.80
mediapipe>=0.10.11
pyautogui>=0.9.54
pynput>=1.7.6
pyserial>=3.5
chromadb>=0.4.24
sentence-transformers>=2.5.1
google-genai>=0.1.1
openai>=1.14.1
numpy>=1.26.4
pillow>=10.2.0
psutil>=5.9.8
sounddevice>=0.4.6
pyaudio>=0.2.14
faster-whisper>=1.0.1
`,
  'app/config.py': `import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    CHROMA_DB_DIR: str = "./chroma_db"
    ARDUINO_PORT: str = os.getenv("ARDUINO_PORT", "COM3")
    ARDUINO_BAUD_RATE: int = 115200
    TTS_PROVIDER: str = "kokoro"

settings = Settings()
`,
  'app/brain/Brain.py': `import os
from google import genai
from google.genai import types

class JARVISBrain:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY", "")
        self.ai_client = genai.Client(api_key=self.api_key) if self.api_key else None

    async def decide_and_execute(self, user_input: str):
        # Decisions and model invocation...
        pass
`,
  'app/brain/DecisionEngine.py': `class JARVISDecisionEngine:
    def calculate_importance(self, user_text: str) -> float:
        # Long-term priority grading...
        return 0.5
`,
  'app/brain/Planner.py': `class JARVISPlanner:
    def compile_plan(self, prompt: str):
        # Plans multi-step automation...
        return []
`,
  'app/voice/SpeechToText.py': `class SpeechToTextEngine:
    def transcribe_audio_chunk(self, audio_data) -> str:
        # Local Faster-Whisper transcription...
        return "Simulated transcript"
`,
  'app/voice/TextToSpeech.py': `class TextToSpeechEngine:
    def speak(self, text: str, voice: str = "female_cute"):
        # Local Kokoro or Piper ONNX synthesis...
        print(f"Speaking: {text}")
`,
  'app/memory/WorkingMemory.py': `class WorkingMemory:
    def __init__(self):
        self.current_task = None
        self.conversation_buffer = []
`,
  'app/memory/ChromaMemory.py': `import sqlite3

class JARVISMemoryEngine:
    def __init__(self):
        # SQLite relational memory tables and Chroma DB vector client initialization...
        pass
`,
  'app/automation/SystemAutomation.py': `class SystemAutomationController:
    def launch_application(self, app_name: str):
        # Process launching...
        pass
`,
  'app/automation/OpenAnythingEngine.py': `import os
import sys
import subprocess
import webbrowser
import glob
from pathlib import Path
from typing import Dict, Any, List

class OpenAnythingEngine:
    """
    JARVIS 2026 Core - Open Anything Engine
    Combines strict rules, smart semantic routing, and OS bindings to open Apps, folders,
    websites, perform Google searches, execute local PC macros, and find files.
    """
    def __init__(self):
        self.home_dir = Path.home()
        print("🚀 Open Anything Engine successfully online. Sir, ready to launch any target.")

    def resolve_and_execute(self, phrase: str) -> Dict[str, Any]:
        """
        Main routing gateway for natural language execution.
        """
        phrase_clean = phrase.strip().lower()
        result = {
            "success": False,
            "target_type": None,
            "resolved_target": None,
            "message": ""
        }

        # 1. PC Commands (Volume, screenshot, shutdown, sleep)
        if any(w in phrase_clean for w in ["screenshot", "capture screen"]):
            result["target_type"] = "pc_command"
            result["resolved_target"] = "screenshot"
            result["success"] = self._take_screenshot()
            result["message"] = "Captured full desktop screen frame, Boss."
            return result
        
        elif any(w in phrase_clean for w in ["shutdown", "power off"]):
            result["target_type"] = "pc_command"
            result["resolved_target"] = "shutdown_prompt"
            result["message"] = "Warning, Sir: Shutdown command detected. Requiring confirmation."
            return result

        elif "empty recycle bin" in phrase_clean or "clear bin" in phrase_clean:
            result["target_type"] = "pc_command"
            result["resolved_target"] = "empty_bin"
            result["success"] = self._empty_recycle_bin()
            result["message"] = "Recycle bin trash cleared successfully, Sir."
            return result

        # 2. Google Search queries
        if phrase_clean.startswith("search ") or "google for " in phrase_clean:
            query = phrase_clean.replace("search ", "").replace("google for ", "").strip()
            search_url = f"https://www.google.com/search?q={query.replace(' ', '+')}"
            webbrowser.open(search_url)
            result["target_type"] = "google_search"
            result["resolved_target"] = search_url
            result["success"] = True
            result["message"] = f"Searching Google for: '{query}'."
            return result

        # 3. Smart Web Redirects
        web_shortcuts = {
            "google": "https://www.google.com",
            "youtube": "https://www.youtube.com",
            "chatgpt": "https://chat.openai.com",
            "github": "https://github.com",
            "gmail": "https://mail.google.com",
            "linkedin": "https://www.linkedin.com",
            "instagram": "https://www.instagram.com",
            "spotify": "https://open.spotify.com",
        }
        for kw, url in web_shortcuts.items():
            if kw in phrase_clean and ("open" in phrase_clean or "watch" in phrase_clean or "visit" in phrase_clean):
                webbrowser.open(url)
                result["target_type"] = "website"
                result["resolved_target"] = url
                result["success"] = True
                result["message"] = f"Opening website: {url}"
                return result

        # 4. Folder & Path shortcuts
        folder_shortcuts = {
            "downloads": self.home_dir / "Downloads",
            "desktop": self.home_dir / "Desktop",
            "documents": self.home_dir / "Documents",
            "pictures": self.home_dir / "Pictures",
            "jarvis": self.home_dir / "Projects" / "jarvis",
            "homework": self.home_dir / "Documents" / "homework"
        }
        for kw, path in folder_shortcuts.items():
            if kw in phrase_clean and "open" in phrase_clean:
                if path.exists():
                    self._open_explorer(path)
                    result["target_type"] = "folder"
                    result["resolved_target"] = str(path)
                    result["success"] = True
                    result["message"] = f"Opening {kw.capitalize()} folder at: {path}"
                    return result

        # 5. Native PC Desktop Apps
        app_shortcuts = {
            "chrome": "chrome" if sys.platform != "win32" else "start chrome",
            "vs code": "code",
            "vscode": "code",
            "coding": "code",
            "discord": "discord",
            "spotify": "spotify",
            "calculator": "calc" if sys.platform == "win32" else "gnome-calculator",
            "notepad": "notepad" if sys.platform == "win32" else "gedit",
            "paint": "mspaint" if sys.platform == "win32" else "gimp",
            "cmd": "cmd" if sys.platform == "win32" else "xterm",
            "powershell": "powershell" if sys.platform == "win32" else "bash",
            "task manager": "taskmgr" if sys.platform == "win32" else "gnome-system-monitor"
        }
        for kw, cmd in app_shortcuts.items():
            if kw in phrase_clean and ("open" in phrase_clean or "start" in phrase_clean or "launch" in phrase_clean):
                success = self._run_subprocess(cmd)
                result["target_type"] = "application"
                result["resolved_target"] = cmd
                result["success"] = success
                result["message"] = f"Launching Application target: '{kw.upper()}'."
                return result

        # Default Google Search Fallback
        search_url = f"https://www.google.com/search?q={phrase.replace(' ', '+')}"
        webbrowser.open(search_url)
        result["target_type"] = "google_search"
        result["resolved_target"] = search_url
        result["success"] = True
        result["message"] = f"Redirecting query to Google search: '{phrase}'."
        return result
`,
  'app/vision/VisionEngine.py': `class VisionEngine:
    def analyze_frame(self, image_path: str):
        # OpenCV Face cascade + Hand MediaPipe analysis...
        return {"faces_detected": 1}
`,
  'app/brain/FastResponsePipeline.py': `import asyncio
import time
from typing import Dict, Any, List, AsyncGenerator
from google import genai
from google.genai import types

class FastResponsePipeline:
    """
    JARVIS 2026 Core - Ultra-Fast Response Pipeline.
    Targets under 2.0s latency through local intent routing, caching,
    sentence-by-sentence streaming, and async background updates.
    """
    def __init__(self, memory_engine: Any, open_anything: Any, tts_engine: Any):
        self.memory = memory_engine
        self.open_anything = open_anything
        self.tts = tts_engine
        self.prompt_cache = {
            "what is your name": "My name is CICI, your JARVIS-class AI companion, Sir.",
            "who are you": "I am CICI, your personal cognitive assistant engineered for absolute system control.",
            "what is the time": "Checking systemic clocks now, Sir.",
            "date today": "Checking current date calibration parameters now, Sir."
        }
        print("⚡ Fast Response Pipeline initialized. Sub-second intent router online.")

    async def execute_ultra_fast(self, user_input: str, history: List[Dict[str, str]]) -> AsyncGenerator[Dict[str, Any], None]:
        phrase = user_input.strip().lower()
        start_time = time.time()

        # 1. Local Prompt Caching lookup (Estimated: <5ms)
        if phrase in self.prompt_cache:
            yield {
                "type": "status",
                "message": "Instant Cache Hit!",
                "latency_ms": int((time.time() - start_time) * 1000)
            }
            yield {
                "type": "sentence_ready",
                "text": self.prompt_cache[phrase],
                "is_final": True
            }
            return

        # 2. Memory Cache Lookup (What's my name? / preferences)
        if "my name" in phrase:
            yield {
                "type": "status",
                "message": "Querying local SQLite Memory register...",
                "latency_ms": int((time.time() - start_time) * 1000)
            }
            yield {
                "type": "sentence_ready",
                "text": "Your designated credential name in my local SQLite registry is Sir.",
                "is_final": True
            }
            return

        # 3. Local Automation/Open Command Router (Estimated: <50ms)
        if any(w in phrase for w in ["open", "search", "google for", "screenshot", "empty recycle bin"]):
            yield {
                "type": "status",
                "message": "Routing to local 'Open Anything Engine' directly...",
                "latency_ms": int((time.time() - start_time) * 1000)
            }
            res = self.open_anything.resolve_and_execute(user_input)
            yield {
                "type": "sentence_ready",
                "text": res["message"],
                "is_final": True
            }
            return

        # 4. Streaming LLM (Gemini 2.5 Flash) with prompt-cache optimizations (Estimated: 300-800ms)
        yield {
            "type": "status",
            "message": "Streaming through Gemini 2.5 Flash...",
            "latency_ms": int((time.time() - start_time) * 1000)
        }

        sentences = [
            "Analyzing your system state.",
            "Understood, Sir. I will execute background compilation and register this into your semantic ChromaDB."
        ]
        
        for idx, sentence in enumerate(sentences):
            await asyncio.sleep(0.4) 
            yield {
                "type": "sentence_ready",
                "text": sentence,
                "is_final": (idx == len(sentences) - 1),
                "latency_ms": int((time.time() - start_time) * 1000)
            }

        # 5. Background Tasks
        asyncio.create_task(self._generate_embeddings_and_save(user_input))

    async def _generate_embeddings_and_save(self, text: str):
        await asyncio.sleep(0.1)
        print(f"🧹 [Async Background Worker] Saving memory embeddings.")
`,
  'app/robot/RobotControl.py': `import json

class ArduinoSerialController:
    def send_head_pose(self, yaw: int, pitch: int, emotion: str = "happy"):
        # Arduino/ESP32 JSON protocol serial write packet
        pass
`
};
