# CICI OS - Production Migration Plan
## Converting Existing Codebase to Signed Windows Desktop AI Assistant

---

## 1. EXECUTIVE SUMMARY

**Current State**: Web app masquerading as desktop app. Monolithic 8,680-line React component, API keys in localStorage, browser-only voice, Python backend disconnected, Electron shell non-functional.

**Target State**: Production Windows desktop application (CICI.exe + CICI Setup.exe) with:
- Electron main process managing Python subprocess lifecycle
- React frontend (Zustand + WebSocket) communicating with Python FastAPI backend
- Local voice pipeline (Porcupine + Silero VAD + Faster Whisper + Kokoro TTS)
- Multi-agent architecture (Event Bus + 15 agents)
- Persistent memory (SQLite + ChromaDB)
- System tray, auto-start, auto-update, signed installer

**Timeline**: 8-10 weeks incremental migration preserving all existing features.

---

## 2. ARCHITECTURE ANALYSIS

### 2.1 Current Component Map

```
┌─────────────────────────────────────────────────────────────────┐
│                        CURRENT STATE                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────┐     HTTP/WS      ┌─────────────────────┐  │
│  │   React App     │◄────────────────►│   Node Server       │  │
│  │  (src/App.tsx)  │   /api/chat      │  (server.ts)        │  │
│  │  8,680 lines    │   /api/chat-stream               │        │
│  │  200+ useState  │                    │  Gemini/Groq/     │  │
│  │  localStorage   │                    │  NVIDIA proxies   │  │
│  └────────┬────────┘                    └────────────────────┘  │
│           │                                                         │
│           │ WebSocket (optional, unused)                           │
│           ▼                                                         │
│  ┌─────────────────┐                                                │
│  │  Python Backend │                                                │
│  │  (backend/)     │                                                │
│  │  FastAPI + WS   │                                                │
│  │  JARVISRouter   │                                                │
│  │  cici_os agents │                                                │
│  └─────────────────┘                                                │
│                                                                     │
│  ┌─────────────────┐                                                │
│  │   Electron      │  ← Not integrated, no Python spawn             │
│  │  (electron/)    │                                                │
│  └─────────────────┘                                                │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 Target Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        TARGET STATE                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                  ELECTRON MAIN PROCESS                   │   │
│  │  • Window management (hide on close, tray, bounds)      │   │
│  │  • Python subprocess lifecycle (spawn/monitor/restart)  │   │
│  │  • Auto-updater (electron-updater + GitHub releases)    │   │
│  │  • Auto-start (Windows registry)                        │   │
│  │  • System tray menu                                     │   │
│  │  • Native notifications                                 │   │
│  │  • IPC bridge (preload.ts)                              │   │
│  └──────────────────────────┬──────────────────────────────┘   │
│                             │                                    │
│              ┌──────────────┼──────────────┐                    │
│              ▼              ▼              ▼                    │
│  ┌─────────────────┐ ┌─────────────┐ ┌─────────────┐          │
│  │  FRONTEND       │ │  PYTHON     │ │  SHARED     │          │
│  │  (React +       │ │  BACKEND    │ │  TYPES      │          │
│  │   Zustand)      │ │  (FastAPI)  │ │  (protocol) │          │
│  │                 │ │             │ │             │          │
│  │ • CoreOrb       │ │ • Event Bus │ │ • WS types  │          │
│  │ • ChatPanel     │ │ • Agent Mgr │ │ • IPC types │          │
│  │ • VoicePanel    │ │ • 15 Agents │ │             │          │
│  │ • Settings      │ │ • Voice     │ │             │          │
│  │ • Memory        │ │ • Memory    │ │             │          │
│  │ • WS Hook       │ │ • Vision    │ │             │          │
│  └────────┬────────┘ └──────┬──────┘ └─────────────┘          │
│           │                 │                                   │
│           └────────┬────────┘                                   │
│                    ▼                                            │
│           ┌─────────────────┐                                   │
│           │  WEBSOCKET      │                                   │
│           │  (localhost:8000)│                                   │
│           └─────────────────┘                                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. CRITICAL WEAKNESSES IDENTIFIED

| # | Category | Issue | Severity | Location |
|---|----------|-------|----------|----------|
| 1 | Security | API keys (Gemini, Groq, NVIDIA) stored in localStorage | CRITICAL | App.tsx:267-269 |
| 2 | Architecture | 8,680-line monolithic App.tsx with 200+ useState | CRITICAL | src/App.tsx |
| 3 | Architecture | No state management (Zustand/Redux) | CRITICAL | src/App.tsx |
| 4 | Integration | Python backend WebSocket exists but frontend doesn't use it primarily | HIGH | App.tsx:285-398 |
| 5 | Voice | Browser-only STT/TTS (no wake word, no VAD, no streaming) | HIGH | App.tsx:975-1863 |
| 6 | Desktop | Electron main.ts spawns Python but no health monitoring | HIGH | electron/main.ts:110-145 |
| 7 | Build | electron-builder config references backend-dist but no PyInstaller step | HIGH | electron-builder.json:18-25 |
| 8 | Memory | localStorage + JSON file only (no SQLite/ChromaDB) | HIGH | backend/memory.py, App.tsx:2001 |
| 9 | Vision | Simulated/mock only (no OpenCV/MediaPipe) | MEDIUM | src/vision/ |
| 10 | Automation | Hardcoded aliases only, no dynamic learning execution | MEDIUM | backend/open_engine.py |
| 11 | Security | No input validation on command execution | MEDIUM | backend/router.py:85-176 |
| 12 | Reliability | No backend crash recovery (only 1.5s retry) | MEDIUM | electron/main.ts:129-133 |
| 13 | UX | Window close = hide, but no tray on all platforms | MEDIUM | electron/main.ts:65-70 |
| 14 | Updates | autoUpdater configured but no publisher setup | MEDIUM | electron/main.ts:172-185 |
| 15 | Logging | Console only, no structured logs to disk | LOW | server.ts, backend/utils.py |

---

## 4. MIGRATION PHASES

### PHASE 1: FOUNDATION (Week 1-2) - Critical Path
**Goal**: Working Python backend with event bus, agents, WebSocket; Electron spawns Python.

#### 1.1 Backend: Complete cici_os Agent Framework
- [ ] `backend/cici_os/events.py` - Event dataclass (already exists)
- [ ] `backend/cici_os/event_bus.py` - Async pub/sub (already exists, needs logger)
- [ ] `backend/cici_os/agent_manager.py` - Registry + routing (exists, needs error handling)
- [ ] `backend/cici_os/task_router.py` - Sequential dispatch (exists)
- [ ] `backend/cici_os/agents/base.py` - Abstract base (exists)
- [ ] `backend/cici_os/agents/intent_agent.py` - Intent classification (exists)
- [ ] `backend/cici_os/agents/desktop_agent.py` - App/folder launcher (exists)
- [ ] `backend/cici_os/agents/browser_agent.py` - Web navigation (exists)
- [ ] `backend/cici_os/agents/system_agent.py` - Telemetry (exists)
- [ ] **NEW** `backend/cici_os/agents/voice_agent.py` - Voice pipeline coordination
- [ ] **NEW** `backend/cici_os/agents/memory_agent.py` - SQLite + ChromaDB
- [ ] **NEW** `backend/cici_os/agents/automation_agent.py` - PyAutoGUI macros
- [ ] **NEW** `backend/cici_os/agents/vision_agent.py` - OpenCV + MediaPipe
- [ ] **NEW** `backend/cici_os/agents/weather_agent.py` - Weather API
- [ ] **NEW** `backend/cici_os/agents/news_agent.py` - News API
- [ ] **NEW** `backend/cici_os/agents/learning_agent.py` - Self-learning
- [ ] **NEW** `backend/cici_os/agents/chief_agent.py` - Orchestrator
- [ ] **NEW** `backend/cici_os/agents/response_agent.py` - Output formatting
- [ ] **NEW** `backend/cici_os/agents/plugin_agent.py` - Plugin management

#### 1.2 Backend: WebSocket Protocol
- [ ] Define strict TypeScript/Python shared protocol (`shared/types/protocol.ts`, `protocol.py`)
- [ ] Message types: `voice_input`, `text_input`, `camera_frame`, `system_command`, `interrupt`
- [ ] Response types: `state_update`, `speech_chunk`, `speech_start`, `speech_end`, `emotion_update`, `automation_event`, `error`, `telemetry`
- [ ] Correlation IDs for request/response tracking
- [ ] Heartbeat/ping-pong for connection health

#### 1.3 Backend: Main.py Refactor
- [ ] Replace `JARVISRouter` with `CiciKernel` + `TaskRouter`
- [ ] WebSocket handler routes to `TaskRouter.route_text()`
- [ ] Maintain backward compatibility for existing WS message format
- [ ] Add structured logging to `logs/backend.log`

#### 1.4 Electron: Python Process Management
- [ ] Robust spawn with `stdio: ['ignore', 'pipe', 'pipe']`
- [ ] Health check endpoint polling (`/api/status`) before WS connect
- [ ] Exponential backoff restart (1s, 2s, 4s, 8s, max 30s)
- [ ] Capture stdout/stderr to `logs/backend.log` with rotation
- [ ] Graceful shutdown on app quit (SIGTERM → SIGKILL after 5s)
- [ ] Environment: `PYTHONUNBUFFERED=1`, bundled backend path resolution

#### 1.5 Electron: Window & Tray
- [ ] `BrowserWindow`: frameless, rounded corners, hardware acceleration, remember bounds
- [ ] Close → hide (not quit), tray menu with all required items
- [ ] Preload: expose only safe IPC (`ciciDesktop` API)
- [ ] CSP headers for security

### PHASE 2: FRONTEND REFACTOR (Week 2-3)
**Goal**: Componentized React app with Zustand, WebSocket hook, no localStorage keys.

#### 2.1 State Management
- [ ] Install Zustand
- [ ] `stores/useCiciStore.ts` - Single source of truth:
  - `aiState`, `emotionIntensity`, `chatHistory`, `settings`, `backendStatus`, `voiceState`, `systemTelemetry`, `memories`, `skills`

#### 2.2 WebSocket Service
- [ ] `services/wsService.ts` - Singleton WS manager:
  - Auto-reconnect with exponential backoff
  - Message queue for offline sends
  - Event emitter for incoming messages
  - Typed send/receive using shared protocol

#### 2.3 Voice Hook
- [ ] `hooks/useVoiceState.ts` - State machine: `idle` → `wake_word` → `vad_listening` → `stt_streaming` → `processing` → `tts_streaming` → `idle`
- [ ] Integrate with Python voice agent (not browser STT/TTS)

#### 2.4 Components (extract from App.tsx)
| Component | Source Lines | Responsibility |
|-----------|--------------|----------------|
| `CoreOrb.tsx` | ~500 | Animated blob + eyes + emotion |
| `AIEyes.tsx` | ~200 | Eye tracking, blink, gaze |
| `ChatPanel.tsx` | ~800 | Message list, input, streaming |
| `VoicePanel.tsx` | ~600 | Waveform, mic, wake word, TTS queue |
| `SettingsPanel.tsx` | ~1200 | All settings tabs |
| `MemoryPanel.tsx` | ~400 | Graph visualization |
| `Dashboard.tsx` | ~500 | System metrics, quick actions |
| `Sidebar.tsx` | ~300 | Navigation |

#### 2.5 App.tsx Slimming
- [ ] Reduce to <200 lines: providers, routing, layout only
- [ ] Remove all `useState` → use store
- [ ] Remove all localStorage API key handling

#### 2.6 Security: API Key Management
- [ ] Remove `customGroqKey`, `customGeminiKey`, `customNvidiaKey` from localStorage
- [ ] Backend reads keys from OS keychain (Windows Credential Manager via `keyring` lib)
- [ ] Settings UI: "Set API Key" → opens secure input → stores in keychain
- [ ] Frontend never sees keys

### PHASE 3: VOICE PIPELINE (Week 3-4)
**Goal**: Local streaming voice (wake word → VAD → STT → LLM → TTS) all in Python.

#### 3.1 Voice Agent Architecture
```
VoiceAgent (orchestrator)
├── WakeWordEngine (Porcupine or custom)
├── VADEngine (Silero VAD ONNX)
├── STTEngine (Faster Whisper streaming)
├── TTSEngine (Kokoro/Piper streaming)
└── SpeechCleaner (text normalization)
```

#### 3.2 Implementation
- [ ] `backend/cici_os/voice/wake_word_engine.py` - Porcupine integration
- [ ] `backend/cici_os/voice/vad_engine.py` - Silero VAD (ONNX Runtime)
- [ ] `backend/cici_os/voice/stt_engine.py` - Faster Whisper (streaming chunks)
- [ ] `backend/cici_os/voice/tts_engine.py` - Kokoro TTS (streaming audio chunks)
- [ ] `backend/cici_os/voice/speech_cleaner.py` - Remove markdown, emojis, URLs for TTS
- [ ] `backend/cici_os/agents/voice_agent.py` - Coordinates pipeline, emits WS events

#### 3.3 Audio I/O
- [ ] `sounddevice` for microphone input (48kHz → 16kHz resample)
- [ ] Stream audio chunks via WebSocket (binary frames)
- [ ] Frontend: AudioWorklet for playback (low latency)

#### 3.4 Interruption Handling
- [ ] User speech during TTS → cancel TTS, process new input
- [ ] VAD detects speech → interrupt signal to voice agent

### PHASE 4: MEMORY & KNOWLEDGE (Week 4-5)
**Goal**: Persistent, queryable memory with semantic search.

#### 4.1 SQLite Store
- [ ] `backend/cici_os/memory/sqlite_store.py` - Tables: `conversations`, `facts`, `preferences`, `skills`, `automations`
- [ ] Migrate from `backend/memory_db.json` and `localStorage`

#### 4.2 ChromaDB Store
- [ ] `backend/cici_os/memory/chroma_store.py` - Vector embeddings for semantic search
- [ ] Collection: `conversations`, `documents`, `code_snippets`
- [ ] Embedding model: `sentence-transformers/all-MiniLM-L6-v2` (local)

#### 4.3 Memory Agent
- [ ] `backend/cici_os/agents/memory_agent.py` - Handles `memory.store`, `memory.recall`, `memory.search`
- [ ] RAG integration for LLM context

#### 4.4 Frontend
- [ ] `MemoryPanel.tsx` - Graph view (react-force-graph), search, CRUD

### PHASE 5: VISION & AUTOMATION (Week 5-6)
**Goal**: Real computer vision and desktop automation.

#### 5.1 Vision Pipeline
- [ ] `backend/cici_os/vision/camera_stream.py` - OpenCV capture (configurable device)
- [ ] `backend/cici_os/vision/face_detector.py` - MediaPipe Face Mesh
- [ ] `backend/cici_os/vision/hand_detector.py` - MediaPipe Hands (gesture recognition)
- [ ] `backend/cici_os/vision/gesture_detector.py` - Wave, point, pinch detection
- [ ] `backend/cici_os/vision/screen_analyzer.py` - OCR (Tesseract) + screen understanding
- [ ] `backend/cici_os/agents/vision_agent.py` - Routes `camera_frame` events

#### 5.2 Automation Engine
- [ ] `backend/cici_os/automation/open_engine.py` - Enhanced `OpenAnythingEngine` with:
  - Windows `startfile`, `where`, `winget` integration
  - Dynamic app discovery (Start Menu, PATH, Registry)
  - Folder shortcuts (known folders via `shell:`)
- [ ] `backend/cici_os/automation/keyboard.py` - PyAutoGUI key sequences
- [ ] `backend/cici_os/automation/mouse.py` - PyAutoGUI mouse control
- [ ] `backend/cici_os/automation/recorder.py` - Record/playback macros
- [ ] `backend/cici_os/agents/automation_agent.py` - Executes learned skills

#### 5.3 Self-Learning
- [ ] `backend/cici_os/agents/learning_agent.py` - Screen recording + OCR + action inference
- [ ] Permission prompt before recording
- [ ] Skill serialization to SQLite

### PHASE 6: LIVE FEATURES & PLUGINS (Week 6-7)
**Goal**: Weather, News, Calendar, GitHub, Spotify, System agents + plugin system.

#### 6.1 External Service Agents
- [ ] `weather_agent.py` - OpenWeatherMap / wttr.in
- [ ] `news_agent.py` - RSS / NewsAPI
- [ ] `calendar_agent.py` - Google Calendar API (OAuth)
- [ ] `email_agent.py` - Gmail API (OAuth)
- [ ] `github_agent.py` - GitHub REST/GraphQL
- [ ] `spotify_agent.py` - Spotify Web API
- [ ] `system_agent.py` - Enhanced (battery, network, disk, processes)

#### 6.2 Plugin System
- [ ] `backend/cici_os/plugin_loader.py` - Dynamic import from `plugins/`
- [ ] Plugin manifest: `plugin.json` (name, version, entry_point, permissions)
- [ ] Sandbox: restricted imports, no filesystem/network without permission
- [ ] Frontend: Plugin marketplace panel

### PHASE 7: DESKTOP POLISH (Week 7-8)
**Goal**: Native Windows app experience.

#### 7.1 Electron Hardening
- [ ] `contextIsolation: true`, `sandbox: true` (where possible)
- [ ] CSP: `script-src 'self'; object-src 'none'`
- [ ] Preload: only expose `ciciDesktop` API (no Node APIs)
- [ ] Frameless window with custom titlebar (drag, minimize, maximize, close)

#### 7.2 Window State Persistence
- [ ] Store bounds in `app.getPath('userData')/window-state.json`
- [ ] Restore on launch

#### 7.3 System Tray (Complete)
- [ ] Icon: custom .ico (multiple sizes)
- [ ] Menu: Open, Pause/Resume Listening, Restart Backend, Logs, Settings, Exit
- [ ] Double-click → show window
- [ ] Right-click → context menu

#### 7.4 Auto-Start
- [ ] `app.setLoginItemSettings({ openAtLogin: true, path: process.execPath })`
- [ ] Settings toggle in UI

#### 7.5 Native Notifications
- [ ] `electron.Notification` for alerts (battery, weather, calendar)
- [ ] Click notification → focus window + relevant tab

#### 7.6 Auto-Updater
- [ ] `electron-updater` with GitHub Releases provider
- [ ] Silent download, prompt install on restart
- [ ] Check on startup + periodic (4h)

### PHASE 8: BUILD & DISTRIBUTION (Week 8-9)
**Goal**: Signed Windows installer + portable exe.

#### 8.1 Python Bundling
- [ ] PyInstaller spec: `backend/cici-backend.spec`
- [ ] Include: `cici_os/`, `backend/*.py`, `requirements.txt`, models (whisper, kokoro, silero)
- [ ] Exclude: `__pycache__`, `.pytest_cache`, tests
- [ ] Output: `backend-dist/cici-backend.exe`

#### 8.2 Electron Build
- [ ] Vite build → `dist/`
- [ ] esbuild → `dist-electron/main.cjs`, `preload.cjs`
- [ ] electron-builder config:
  - `asarUnpack: ['backend/**/*']`
  - `extraResources: [{ from: 'backend-dist', to: 'backend' }]`
  - NSIS: desktop shortcut, start menu, uninstaller
  - Portable: `target: ['nsis', 'portable']`

#### 8.3 Code Signing (Production)
- [ ] Windows EV certificate (or standard with SmartScreen reputation building)
- [ ] `electron-builder` sign config
- [ ] Timestamp server

#### 8.4 Build Scripts
- [ ] `scripts/build-windows.bat` - Full pipeline
- [ ] `scripts/package-python.bat` - PyInstaller only
- [ ] GitHub Actions workflow for CI/CD

### PHASE 9: TESTING & OPTIMIZATION (Week 9-10)
**Goal**: Production quality.

#### 9.1 Performance Targets
| Metric | Target | Validation |
|--------|--------|------------|
| Cold start | < 5s | Splash screen → interactive |
| Voice response | < 2s | Wake word → first TTS chunk |
| Automation latency | < 500ms | Command → app launch |
| Memory search | < 100ms | SQLite + ChromaDB query |
| WS latency | < 50ms | Localhost ping-pong |
| Idle CPU | < 5% | VAD-based wake, no continuous STT |
| RAM | < 500MB | Model quantization, lazy load |

#### 9.2 Testing Checklist
- [ ] Installer: double-click → install → launch → works
- [ ] Auto-start: reboot → tray icon present
- [ ] Tray: close window → tray → open → works
- [ ] Voice: "Hey CICI" → wake → "Open Chrome" → Chrome opens
- [ ] Voice: "What's weather" → spoken response with temperature
- [ ] Memory: restart app → conversations persist
- [ ] Update: publish new version → auto-download → prompt install
- [ ] Crash: kill Python → auto-restart → WS reconnect
- [ ] Security: no keys in localStorage, env, or logs

---

## 5. BACKWARD COMPATIBILITY STRATEGY

### 5.1 WebSocket Protocol Versioning
```python
# Backend accepts both old and new message formats
# Old: {"type": "speech_input", "text": "..."}
# New: {"type": "voice_input", "payload": {"text": "..."}, "requestId": "..."}

# Response translation layer in WS handler
```

### 5.2 Settings Migration
- On first launch: read `localStorage` keys → write to keychain/SQLite → delete from localStorage
- Migration flag in SQLite `meta` table

### 5.3 Memory Migration
- Read `backend/memory_db.json` → import to SQLite
- Read `localStorage.cici_memories` → import to ChromaDB
- Read `localStorage.cici_chat_history` → import to SQLite `conversations`

### 5.4 Frontend Feature Parity
All existing App.tsx features must work:
- [ ] Chat with AI (Gemini/Groq/NVIDIA fallback)
- [ ] Voice commands (browser STT → Python backend)
- [ ] Clap detection (browser audio → Python backend)
- [ ] Wake word (browser → Python)
- [ ] Open Anything (apps, folders, websites)
- [ ] Self-learning skills
- [ ] Vision sketchpad
- [ ] Dashboard (stocks, crypto, weather, news, calendar, email)
- [ ] Settings (all tabs)
- [ ] Automation logs
- [ ] Memory graph
- [ ] File browser
- [ ] Calendar
- [ ] Theme switching

---

## 6. FILE STRUCTURE (TARGET)

```
cici-os/
├── electron/                  # Electron main process
│   ├── main.ts               # Window, tray, Python spawn, updater
│   ├── preload.ts            # IPC bridge (contextBridge)
│   ├── tray.ts               # System tray menu
│   ├── updater.ts            # Auto-update logic
│   ├── window.ts             # Window state management
│   └── ipc-handlers.ts       # IPC handlers
│
├── frontend/                  # React app (separate Vite project)
│   ├── src/
│   │   ├── main.tsx          # Entry point
│   │   ├── App.tsx           # Thin orchestrator (<200 lines)
│   │   ├── components/
│   │   │   ├── CoreOrb.tsx
│   │   │   ├── AIEyes.tsx
│   │   │   ├── ChatPanel.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── SettingsPanel.tsx
│   │   │   ├── MemoryPanel.tsx
│   │   │   ├── VoicePanel.tsx
│   │   │   ├── VisionPanel.tsx
│   │   │   └── AutomationPanel.tsx
│   │   ├── hooks/
│   │   │   ├── useWebSocket.ts
│   │   │   ├── useVoiceState.ts
│   │   │   ├── useEmotionSync.ts
│   │   │   ├── useSystemTelemetry.ts
│   │   │   └── useLocalStorage.ts
│   │   ├── services/
│   │   │   ├── wsService.ts
│   │   │   ├── voiceService.ts
│   │   │   └── memoryService.ts
│   │   ├── stores/
│   │   │   └── useCiciStore.ts (Zustand)
│   │   ├── types/
│   │   │   └── index.ts
│   │   └── utils/
│   │       ├── textCleaner.ts
│   │       └── emotionDetector.ts
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                   # Python FastAPI backend
│   ├── cici_os/
│   │   ├── __init__.py
│   │   ├── main.py           # FastAPI entry
│   │   ├── config.py         # Pydantic settings
│   │   ├── event_bus.py      # Async pub/sub
│   │   ├── agent_manager.py  # Agent registry
│   │   ├── task_router.py    # Sequential dispatch
│   │   ├── plugin_loader.py  # Dynamic plugins
│   │   ├── security.py       # Keyring, validation
│   │   ├── logging_config.py # Structured logging
│   │   ├── websocket_handler.py # WS connection manager
│   │   ├── agents/
│   │   │   ├── __init__.py
│   │   │   ├── base_agent.py
│   │   │   ├── chief_agent.py
│   │   │   ├── intent_agent.py
│   │   │   ├── desktop_agent.py
│   │   │   ├── browser_agent.py
│   │   │   ├── weather_agent.py
│   │   │   ├── news_agent.py
│   │   │   ├── memory_agent.py
│   │   │   ├── vision_agent.py
│   │   │   ├── automation_agent.py
│   │   │   ├── voice_agent.py
│   │   │   ├── emotion_agent.py
│   │   │   ├── learning_agent.py
│   │   │   ├── search_agent.py
│   │   │   ├── system_agent.py
│   │   │   ├── calendar_agent.py
│   │   │   ├── email_agent.py
│   │   │   ├── robot_agent.py
│   │   │   └── plugin_agent.py
│   │   ├── voice/
│   │   │   ├── wake_word_engine.py
│   │   │   ├── vad_engine.py
│   │   │   ├── stt_engine.py
│   │   │   ├── tts_engine.py
│   │   │   └── speech_cleaner.py
│   │   ├── memory/
│   │   │   ├── sqlite_store.py
│   │   │   ├── chroma_store.py
│   │   │   ├── conversation_store.py
│   │   │   └── skill_store.py
│   │   ├── vision/
│   │   │   ├── camera_stream.py
│   │   │   ├── face_detector.py
│   │   │   ├── hand_detector.py
│   │   │   ├── gesture_detector.py
│   │   │   └── screen_analyzer.py
│   │   ├── automation/
│   │   │   ├── open_engine.py
│   │   │   ├── keyboard.py
│   │   │   ├── mouse.py
│   │   │   └── recorder.py
│   │   └── services/
│   │       ├── weather_service.py
│   │       ├── news_service.py
│   │       ├── search_service.py
│   │       └── calendar_service.py
│   ├── requirements.txt
│   ├── pyproject.toml
│   └── cici-backend.spec     # PyInstaller spec
│
├── shared/                    # Shared types
│   └── types/
│       ├── protocol.ts       # WS message types (TS)
│       └── protocol.py       # WS message types (Python)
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
├── package.json               # Root workspace
├── electron-builder.json
├── tsconfig.json
├── tailwind.config.ts
└── README.md
```

---

## 7. IMPLEMENTATION ORDER (DEPENDENCY GRAPH)

```
Phase 1.1-1.3 (Backend Core) ──┐
                               ├──→ Phase 1.4 (Electron + Python)
Phase 1.5 (Electron Window) ───┘         │
                                        ▼
Phase 2.1 (Zustand Store) ──→ Phase 2.2 (WS Service) ──→ Phase 2.3-2.6 (Components)
                                        │
                                        ▼
Phase 3 (Voice Pipeline) ◄──────────────┘
                                        │
                                        ▼
Phase 4 (Memory) ◄──────────────────────┘
                                        │
                                        ▼
Phase 5 (Vision + Automation) ◄─────────┘
                                        │
                                        ▼
Phase 6 (Live Features + Plugins) ◄─────┘
                                        │
                                        ▼
Phase 7 (Desktop Polish) ◄──────────────┘
                                        │
                                        ▼
Phase 8 (Build + Dist) ◄────────────────┘
                                        │
                                        ▼
Phase 9 (Testing + Optimization)
```

---

## 8. RISK MITIGATION

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| PyInstaller bundle size >500MB | High | Medium | Quantize models (int8), exclude unused deps, lazy download models |
| Silero VAD / Faster Whisper Windows compatibility | Medium | High | Test on Windows 10/11 early, fallback to browser STT |
| Electron + Python subprocess communication failures | Medium | High | Health checks, structured logging, auto-restart |
| Auto-updater GitHub rate limits | Low | Medium | Use GitHub Releases, cache, fallback URLs |
| Code signing certificate cost/delay | Medium | Medium | Budget for EV cert, start with unsigned + SmartScreen reputation |
| WebSocket binary audio latency | Low | High | AudioWorklet, opus encoding, chunked streaming |
| Memory (SQLite + ChromaDB) migration data loss | Low | Critical | Backup before migrate, verify row counts, rollback script |

---

## 9. SUCCESS CRITERIA (DEFINITION OF DONE)

- [ ] **CICI.exe** - Portable executable runs without install
- [ ] **CICI Setup.exe** - NSIS installer with shortcuts, uninstaller
- [ ] **Desktop shortcut** created on install
- [ ] **Start Menu shortcut** created on install
- [ ] **Auto-start** toggle works (Windows registry)
- [ ] **System tray** - hide on close, menu works
- [ ] **Native notifications** - battery, weather, calendar
- [ ] **Auto-update** - checks GitHub releases, downloads, installs on restart
- [ ] **Voice pipeline** - "Hey CICI" → wake → stream STT → LLM → stream TTS
- [ ] **Local commands** - "Open Chrome" → <500ms, no LLM
- [ ] **Memory persists** - restart app → chat, facts, skills survive reboot
- [ ] **Security** - no API keys in localStorage, env, logs, or bundle
- [ ] **Performance** - all targets in Section 9.1 met
- [ ] **Crash recovery** - Python crash → auto-restart → WS reconnect

---

## 10. NEXT IMMEDIATE ACTIONS

1. **Create `MIGRATION_PLAN.md`** (this document) - ✓ Done
2. **Set up new folder structure** - `mkdir -p` for all target directories
3. **Initialize frontend as separate Vite+React+TS+Zustand project** in `frontend/`
4. **Complete `cici_os` backend agents** (voice, memory, vision, automation, learning, chief, response, plugin)
5. **Implement WebSocket protocol** (shared/types)
6. **Wire Electron main.ts → Python subprocess → WebSocket → Frontend**

---

## 11. VALIDATION CHECKLIST FOR EACH PHASE

### Phase 1 Complete When:
- [ ] `python -m backend.cici_os.main` starts FastAPI on :8000
- [ ] `ws://localhost:8000/ws` accepts connections
- [ ] `EventBus` publishes/subscribes events
- [ ] `AgentManager` routes `user.command` → `IntentAgent` → `DesktopAgent` → opens calculator
- [ ] Electron `npm run dev:desktop` spawns Python, shows window, tray works

### Phase 2 Complete When:
- [ ] Frontend builds independently (`cd frontend && npm run build`)
- [ ] `useCiciStore` manages all state
- [ ] `useWebSocket` connects to Python backend
- [ ] All 8 components render without errors
- [ ] Settings panel saves to backend (not localStorage)

### Phase 3 Complete When:
- [ ] "Hey CICI" detected by Porcupine → `voice_agent` emits `wake_word_detected`
- [ ] VAD triggers on speech → STT streams tokens → WS `speech_chunk`
- [ ] LLM response → TTS streams audio chunks → Frontend plays via AudioWorklet
- [ ] Interruption works (speak during TTS → cancels TTS, processes new input)

### Phase 8 Complete When:
- [ ] `scripts/build-windows.bat` produces `release/CICI Setup.exe` and `release/CICI.exe`
- [ ] Installer runs on clean Windows VM → app launches → all features work

---

**Document Version**: 1.0  
**Author**: Principal Software Architect  
**Status**: Ready for Implementation