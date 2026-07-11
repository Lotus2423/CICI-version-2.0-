# CICI OS Architecture Audit & Design Document

## Project: CICI OS (JARVIS 2026)
## Version: 3.0.0
## Status: Production Refactor

---

## 1. AUDIT FINDINGS

### 1.1 Critical Issues Found

| Issue | Severity | Location | Impact |
|-------|----------|----------|--------|
| Monolithic 8,680-line App.tsx | CRITICAL | src/App.tsx | Unmaintainable, slow builds, massive re-renders |
| API keys stored in localStorage | CRITICAL | App.tsx settings | Security vulnerability |
| No Electron wrapper | CRITICAL | N/A | Not a desktop app |
| Browser TTS only | HIGH | Voice system | No Kokoro/Piper integration |
| Python backend not properly connected | HIGH | WebSocket | Frontend/backend disconnected |
| Duplicate AI engine logic | HIGH | backend/ai.py, backend/app/brain/Brain.py | 3 copies of Gemini client |
| No event bus architecture | HIGH | backend | Tight coupling, no multi-agent system |
| Memory only localStorage | HIGH | src/memory | No persistent SQLite/ChromaDB |
| No proper build system | HIGH | package.json | Cannot produce .exe installer |
| Wake word uses browser API | MEDIUM | src/voice | Needs Python Silero VAD + Faster Whisper |
| No VAD integration | MEDIUM | voice | No proper voice activity detection |
| Clap detection in browser only | MEDIUM | App.tsx | No camera wave detection |
| No plugin system | MEDIUM | backend | Cannot extend without code changes |
| No auto-update | MEDIUM | N/A | Manual reinstallation required |
| No system tray | MEDIUM | N/A | App closes on X button |

### 1.2 Architecture Problems

1. **Frontend State Management**: 200+ useState calls in single file. No state management library.
2. **WebSocket**: Python backend WebSocket exists but frontend uses a secondary connection instead of primary architecture.
3. **AI Routing**: Node server (server.ts) handles AI calls, but Python backend should be the brain.
4. **Voice Pipeline**: No unified pipeline. Browser STT + Browser TTS instead of Python streaming.
5. **Vision**: Completely simulated/mock. No real OpenCV/MediaPipe integration.
6. **Automation**: Hardcoded aliases only. No dynamic learning.
7. **Memory**: Frontend memory is JSON in localStorage. Backend memory is separate JSON file. No sync.

### 1.3 Performance Issues

- 60FPS animation loop runs constantly even when idle
- Speech recognition restarts on every state change
- LocalStorage read/write on every keystroke
- No memoization on expensive components
- requestAnimationFrame loops never properly cleaned up
- WebSocket reconnects every 5 seconds when offline

---

## 2. NEW ARCHITECTURE DESIGN

### 2.1 Multi-Agent Event-Driven Architecture

```
User Input (Voice/Text/Camera)
        |
        v
+-------+-------+
|  Chief Agent  |  <-- Orchestrator, no AI for simple tasks
|  (Event Bus)  |
+-------+-------+
        |
        v
+-------+-------+-------+-------+-------+
| Intent Agent | Wake Word | Emotion | Vision |
+-------+-------+-------+-------+-------+
        |
        v
+-------+-------+-------+-------+-------+-------+-------+-------+
| Desktop | Browser | Weather | News | Memory | File | Calendar |
| Agent   | Agent   | Agent   | Agent| Agent  | Agent| Agent    |
+-------+-------+-------+-------+-------+-------+-------+-------+
        |
        v
+-------+-------+
| Response Agent |  <-- Formats output
+-------+-------+
        |
        v
+-------+-------+
| Voice Agent    |  <-- TTS
+-------+-------+
        |
        v
    User Hears
```

### 2.2 Event Bus Protocol

```python
class Event:
    type: str       # "intent_detected", "command_execute", "response_ready"
    source: str     # agent_id
    target: str     # agent_id or "broadcast"
    payload: dict   # data
    correlation_id: str  # for tracking request/response
    timestamp: float
```

### 2.3 Local Command Executor

Direct execution WITHOUT LLM for:
- Open app (chrome, vscode, notepad, etc.)
- Open folder (downloads, desktop, documents)
- Open website (youtube, github, gmail)
- Search google
- System commands (shutdown, restart, lock, sleep)
- Volume/brightness control
- Screenshot
- Clipboard operations

### 2.4 LLM Usage Rules

ONLY use LLM for:
- Reasoning and complex conversations
- Coding help
- Writing/editing
- Planning and decision making
- Learning from user demonstrations
- Emotional analysis of text

NEVER use LLM for:
- Opening applications
- System automation
- File operations
- Weather lookups (use API directly)
- News lookups (use API directly)

---

## 3. FOLDER STRUCTURE (New)

```
cici-os/
├── electron/                  # Desktop shell
│   ├── main.ts               # Electron main process
│   ├── preload.ts            # IPC bridge
│   ├── tray.ts               # System tray
│   ├── updater.ts            # Auto-update (electron-updater)
│   ├── window.ts             # Window management
│   └── ipc-handlers.ts       # Python process management
│
├── frontend/                  # React UI (moved from src/)
│   ├── src/
│   │   ├── main.tsx          # Entry point
│   │   ├── App.tsx           # Thin orchestrator (max 200 lines)
│   │   ├── components/
│   │   │   ├── CoreOrb.tsx       # The animated blob
│   │   │   ├── AIEyes.tsx        # Eye animations
│   │   │   ├── ChatPanel.tsx     # Chat interface
│   │   │   ├── Dashboard.tsx     # Main dashboard
│   │   │   ├── Sidebar.tsx       # Navigation sidebar
│   │   │   ├── SettingsPanel.tsx # Settings UI
│   │   │   ├── MemoryPanel.tsx   # Memory viewer
│   │   │   ├── VoicePanel.tsx    # Voice controls
│   │   │   ├── VisionPanel.tsx   # Camera/vision
│   │   │   └── AutomationPanel.tsx
│   │   ├── hooks/
│   │   │   ├── useWebSocket.ts       # Unified WS connection
│   │   │   ├── useVoiceState.ts      # Voice state machine
│   │   │   ├── useEmotionSync.ts     # Emotion sync hook
│   │   │   ├── useSystemTelemetry.ts # CPU/RAM/battery
│   │   │   └── useLocalStorage.ts    # Safe localStorage
│   │   ├── services/
│   │   │   ├── eventService.ts       # Frontend event bus
│   │   │   ├── voiceService.ts       # Voice API calls
│   │   │   └── memoryService.ts      # Memory API calls
│   │   ├── stores/
│   │   │   └── useCiciStore.ts       # Zustand global state
│   │   ├── types/
│   │   │   └── index.ts
│   │   └── utils/
│   │       ├── textCleaner.ts      # Remove markdown/punctuation for speech
│   │       └── emotionDetector.ts
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                   # Python FastAPI (production)
│   ├── cici_os/              # Main package
│   │   ├── __init__.py
│   │   ├── main.py           # FastAPI entry
│   │   ├── config.py         # Settings (pydantic)
│   │   ├── event_bus.py      # Event bus core
│   │   ├── agent_manager.py  # Agent registry & lifecycle
│   │   ├── task_router.py    # Task routing & parallel execution
│   │   ├── plugin_loader.py  # Dynamic plugin loading
│   │   ├── security.py       # API key management, input validation
│   │   ├── logging_config.py # Structured logging
│   │   ├── websocket_handler.py # WebSocket connection manager
│   │   ├── agents/           # All agents
│   │   │   ├── __init__.py
│   │   │   ├── base_agent.py      # Abstract base class
│   │   │   ├── chief_agent.py     # Orchestrator
│   │   │   ├── intent_agent.py    # Intent classification
│   │   │   ├── desktop_agent.py   # App/folder launcher
│   │   │   ├── browser_agent.py   # Website navigation
│   │   │   ├── weather_agent.py   # Weather API
│   │   │   ├── news_agent.py      # News aggregation
│   │   │   ├── memory_agent.py    # SQLite + ChromaDB
│   │   │   ├── vision_agent.py    # Camera + OpenCV
│   │   │   ├── automation_agent.py # PyAutoGUI macros
│   │   │   ├── voice_agent.py     # STT + TTS pipeline
│   │   │   ├── emotion_agent.py   # Emotion analysis
│   │   │   ├── learning_agent.py  # Self-learning from demos
│   │   │   ├── search_agent.py    # Google search
│   │   │   ├── system_agent.py    # System telemetry
│   │   │   ├── calendar_agent.py  # Calendar integration
│   │   │   ├── email_agent.py     # Gmail integration
│   │   │   ├── robot_agent.py     # ESP32 serial control
│   │   │   └── plugin_agent.py    # Plugin management
│   │   ├── voice/            # Voice pipeline
│   │   │   ├── wake_word_engine.py   # Porcupine/Snowboy or custom
│   │   │   ├── vad_engine.py         # Silero VAD
│   │   │   ├── stt_engine.py         # Faster Whisper streaming
│   │   │   ├── tts_engine.py         # Kokoro / Piper TTS
│   │   │   └── speech_cleaner.py     # Text normalization
│   │   ├── memory/           # Memory systems
│   │   │   ├── sqlite_store.py       # Relational facts
│   │   │   ├── chroma_store.py       # Vector semantic memory
│   │   │   ├── conversation_store.py # Chat history
│   │   │   └── skill_store.py        # Learned automations
│   │   ├── vision/           # Vision pipeline
│   │   │   ├── camera_stream.py      # OpenCV capture
│   │   │   ├── face_detector.py      # Face recognition
│   │   │   ├── hand_detector.py      # MediaPipe hands
│   │   │   ├── gesture_detector.py   # Wave detection
│   │   │   └── screen_analyzer.py    # OCR + screen understanding
│   │   ├── automation/       # Desktop automation
│   │   │   ├── open_engine.py        # Open anything
│   │   │   ├── keyboard.py           # Key simulation
│   │   │   ├── mouse.py              # Mouse simulation
│   │   │   └── recorder.py           # Screen/mouse recording
│   │   └── services/         # External APIs
│   │       ├── weather_service.py
│   │       ├── news_service.py
│   │       ├── search_service.py
│   │       └── calendar_service.py
│   ├── requirements.txt
│   └── pyproject.toml        # Modern Python packaging
│
├── shared/                    # Shared types between frontend/backend
│   └── types/
│       └── protocol.ts       # WebSocket message types
│       └── protocol.py
│
├── build/                     # Build artifacts
│   └── .gitkeep
│
├── config/                    # Runtime config
│   ├── default.json
│   └── schema.json
│
├── logs/                      # Runtime logs
│   └── .gitkeep
│
├── plugins/                   # Plugin directory
│   └── .gitkeep
│
├── scripts/                   # Build scripts
│   ├── build-windows.bat
│   ├── build-electron.bat
│   └── package-python.bat
│
├── assets/                    # Static assets
│   ├── icons/
│   ├── sounds/
│   └── fonts/
│
├── package.json               # Root (workspace)
├── electron-builder.json      # Electron builder config
├── tsconfig.json
├── tailwind.config.ts
└── README.md
```

---

## 4. KEY TECHNICAL DECISIONS

### 4.1 State Management
- **Frontend**: Zustand (lightweight, no boilerplate, better than Redux for this)
- **Backend**: Event bus + agent state machines

### 4.2 Voice Pipeline
- **Wake Word**: Porcupine (local, fast, custom) or Python custom detector
- **VAD**: Silero VAD (onnx runtime, lightweight)
- **STT**: Faster Whisper (streaming, local)
- **TTS**: Kokoro TTS (local, high quality, female voices)
- **All runs in Python**, streams audio chunks via WebSocket to frontend

### 4.3 WebSocket Protocol

```typescript
// Frontend -> Backend
interface WSCommand {
  type: 'voice_input' | 'text_input' | 'camera_frame' | 'system_command' | 'interrupt';
  payload: any;
  requestId: string;
}

// Backend -> Frontend
interface WSResponse {
  type: 'state_update' | 'speech_chunk' | 'speech_start' | 'speech_end' | 'emotion_update' | 'automation_event' | 'error' | 'telemetry';
  payload: any;
  requestId: string;
}
```

### 4.4 Build Pipeline
1. Python backend -> PyInstaller executable (or run as subprocess)
2. Frontend -> Vite build -> static files
3. Electron -> bundles frontend + launches Python subprocess
4. electron-builder -> creates .exe installer + portable .exe
5. Auto-update via GitHub releases + electron-updater

### 4.5 Security
- API keys in OS keychain (Windows Credential Manager) via `keyring` library
- No secrets in localStorage, environment variables, or code
- Input validation on all commands before execution
- Sandbox for plugin execution

---

## 5. PERFORMANCE TARGETS

| Metric | Target | Implementation |
|--------|--------|----------------|
| Cold start | < 5s | Lazy loading, splash screen, parallel init |
| Voice response | < 2s | Streaming STT + streaming LLM + streaming TTS |
| Automation latency | < 500ms | Local execution, no LLM for simple commands |
| Memory search | < 100ms | SQLite + ChromaDB local |
| WebSocket latency | < 50ms | Localhost, binary protocol where possible |
| CPU usage (idle) | < 5% | VAD-based wake, not continuous processing |
| RAM usage | < 500MB | Model quantization, lazy loading |

---

## 6. MIGRATION PLAN

### Phase 1: Foundation (Critical Path)
1. Create new folder structure
2. Build Python event bus + agent manager
3. Build core agents (Chief, Intent, Desktop, Browser, Voice, Emotion, System)
4. Build unified WebSocket handler
5. Connect Python backend to frontend

### Phase 2: Capabilities
6. Implement full voice pipeline (Silero VAD + Faster Whisper + Kokoro TTS)
7. Implement memory system (SQLite + ChromaDB)
8. Implement vision system (OpenCV + MediaPipe)
9. Implement automation system (Open Anything + PyAutoGUI)

### Phase 3: Desktop Integration
10. Add Electron wrapper
11. System tray integration
12. Auto-start with Windows
13. Auto-update system

### Phase 4: Polish
14. Frontend componentization (break up App.tsx)
15. Emotion sync across voice/blob/eyes
16. Morning briefing automation
17. Self-learning engine
18. Plugin system
19. Build system + installer

---

## 7. FILES TO CREATE / MODIFY

### New Files (Backend - Python)
- cici_os/main.py
- cici_os/config.py
- cici_os/event_bus.py
- cici_os/agent_manager.py
- cici_os/task_router.py
- cici_os/websocket_handler.py
- cici_os/agents/base_agent.py
- cici_os/agents/chief_agent.py
- cici_os/agents/intent_agent.py
- cici_os/agents/desktop_agent.py
- cici_os/agents/browser_agent.py
- cici_os/agents/voice_agent.py
- cici_os/agents/emotion_agent.py
- cici_os/agents/system_agent.py
- cici_os/agents/weather_agent.py
- cici_os/agents/memory_agent.py
- cici_os/voice/vad_engine.py
- cici_os/voice/stt_engine.py
- cici_os/voice/tts_engine.py
- cici_os/memory/sqlite_store.py
- cici_os/memory/chroma_store.py
- cici_os/automation/open_engine.py
- cici_os/security.py

### New Files (Frontend - React)
- frontend/src/main.tsx
- frontend/src/App.tsx (thin, 200 lines max)
- frontend/src/stores/useCiciStore.ts (Zustand)
- frontend/src/hooks/useWebSocket.ts
- frontend/src/hooks/useVoiceState.ts
- frontend/src/hooks/useEmotionSync.ts
- frontend/src/components/CoreOrb.tsx
- frontend/src/components/AIEyes.tsx
- frontend/src/components/ChatPanel.tsx
- frontend/src/components/Dashboard.tsx
- frontend/src/components/Sidebar.tsx
- frontend/src/components/SettingsPanel.tsx
- frontend/src/components/VoicePanel.tsx
- frontend/src/services/voiceService.ts
- frontend/src/services/eventService.ts
- frontend/src/utils/textCleaner.ts

### New Files (Electron)
- electron/main.ts
- electron/preload.ts
- electron/tray.ts
- electron/updater.ts
- electron/window.ts
- electron/ipc-handlers.ts

### Build Files
- package.json (root workspace)
- electron-builder.json
- scripts/build-windows.bat
- scripts/build-electron.bat
- scripts/package-python.bat

### Files to DELETE (Deprecated)
- server.ts (Node AI proxy - replaced by Python backend)
- src/tts/ttsProxy.ts (replaced by Python TTS)
- backend/app/brain/Brain.py (duplicate logic)
- backend/app/brain/FastResponsePipeline.py (duplicate)
- backend/app/brain/Planner.py (moved to task_router)
- backend/app/brain/DecisionEngine.py (moved to intent_agent)
- backend/ai.py (duplicate Gemini client)
- backend/memory.py (replaced by SQLite store)
- backend/automation.py (replaced by automation_agent)
- backend/open_engine.py (replaced by open_engine)
- backend/router.py (replaced by chief_agent + task_router)
- backend/utils.py (replaced by structured logging)
- backend/main.py (replaced by cici_os/main.py)
- backend/app/ (entire directory replaced)

---

## 8. RISK MITIGATION

| Risk | Mitigation |
|------|------------|
| Python dependency hell | Use pip + requirements.txt, bundle with PyInstaller or venv |
| Large model sizes | Use quantized models (int8), download on first run |
| WebSocket reliability | Auto-reconnect with exponential backoff, heartbeat ping |
| Electron security | ContextIsolation, sandbox, preload scripts |
| Windows compatibility | Test on Windows 10/11, use pywin32 for system integration |
| Startup time | Show splash screen, lazy-load non-critical models |
| Memory leaks | Use weakrefs, clean up event listeners, bounded queues |

---

## 9. SUCCESS CRITERIA

- [ ] Double-click CICI.exe -> app launches with splash screen
- [ ] Python backend auto-starts in background
- [ ] WebSocket connects automatically
- [ ] Voice pipeline loads (wake word, VAD, STT, TTS)
- [ ] Say "Hey CICI" -> wakes up, responds with greeting
- [ ] Say "Open Chrome" -> Chrome opens instantly (<500ms)
- [ ] Say "What's the weather" -> weather API response, spoken aloud
- [ ] Minimize to system tray, close from tray menu
- [ ] Auto-start with Windows option works
- [ ] Installer creates desktop shortcut, registers uninstall
- [ ] Auto-update checks for new versions
- [ ] Memory persists across sessions (SQLite)
- [ ] No API keys visible in code, localStorage, or env files
- [ ] App does not crash on any error, graceful degradation
- [ ] CPU < 5% when idle, RAM < 500MB

---

END OF ARCHITECTURE DOCUMENT
