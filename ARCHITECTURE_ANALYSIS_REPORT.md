# CICI OS - Comprehensive Architecture Analysis Report

**Project Path:** `C:\Users\lotus\OneDrive\Documents\Desktop\cici`  
**Analysis Date:** 2026-07-11  
**Version:** 3.0.0 (Production Refactor in Progress)

---

## 1. EXECUTIVE SUMMARY

CICI OS is a Windows Desktop AI Operating System in active migration from a **legacy monolithic architecture** to a **production-grade multi-agent event-driven architecture**. The repository currently contains **two parallel implementations** with significant technical debt and critical security vulnerabilities.

### Current State
- **Legacy Frontend**: 8,680-line `src/App.tsx` with 200+ `useState`, API keys in localStorage, browser-only voice
- **New Frontend**: Fresh Vite+React+Zustand structure (only 3 files created)
- **Legacy Backend**: Node.js Express proxy (`server.ts`) + duplicate Python monoliths (`backend/`)
- **New Backend**: FastAPI + Event Bus + 15 modular agents (`backend/cici_os/`) - ~40% complete
- **Electron Shell**: Functional but missing health checks, CSP, sandbox, proper build pipeline

### Critical Blockers
1. **SECURITY**: API keys stored in localStorage (exploitable)
2. **ARCHITECTURE**: Two backends, two frontends, massive duplicate logic
3. **VOICE**: No local pipeline (wake word, VAD, streaming STT/TTS)
4. **MEMORY**: No persistent semantic memory (SQLite + ChromaDB)
5. **BUILD**: No working installer pipeline (PyInstaller + electron-builder)

---

## 2. CURRENT ARCHITECTURE

### 2.1 High-Level Component Map

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CICI OS CURRENT STATE                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                      ELECTRON MAIN PROCESS                          │   │
│  │  electron/main.ts (204 lines)                                       │   │
│  │  • Spawns Python backend subprocess                                 │   │
│  │  • Manages BrowserWindow (frameless, hidden on close)              │   │
│  │  • System tray with menu (Open, Pause/Resume, Restart, Logs, Exit) │   │
│  │  • Auto-updater (electron-updater) - configured but no publisher  │   │
│  │  • IPC handlers: backend status, restart, auto-start               │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                    │                                        │
│                    IPC (preload.ts)│                                        │
│                                    ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                      REACT FRONTEND (Vite + React 19)               │   │
│  │  frontend/src/App.tsx (151 lines - NEW modular structure)          │   │
│  │  │── stores/useCiciStore.ts (Zustand - NOT YET CREATED)            │   │
│  │  │── hooks/useWebSocket.ts (NOT YET CREATED)                       │   │
│  │  │── components/ (CoreOrb, ChatPanel, Sidebar, SettingsPanel,     │   │
│  │  │                VoicePanel, Dashboard, MemoryPanel)             │   │
│  │  │── services/ (voiceService, memoryService, eventService)        │   │
│  │  │── utils/ (textCleaner, emotionDetector)                        │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                    │                                        │
│                    WebSocket (ws://localhost:8000/ws)                     │
│                                    ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     PYTHON BACKEND (FastAPI)                        │   │
│  │  ┌─────────────────────┐  ┌─────────────────────────────────────┐  │   │
│  │  │  NEW: cici_os/      │  │  LEGACY: backend/                   │  │   │
│  │  │  (Active Development)│  │  (Deprecated but still running)   │  │   │
│  │  │                     │  │                                     │  │   │
│  │  │  main.py           │  │  main.py (legacy)                   │  │   │
│  │  │  kernel.py         │  │  router.py (JARVISRouter)           │  │   │
│  │  │  event_bus.py      │  │  ai.py (Gemini client)              │  │   │
│  │  │  agent_manager.py  │  │  memory.py (JSON file)              │  │   │
│  │  │  task_router.py    │  │  automation.py                      │  │   │
│  │  │  agents/ (15 agents)│  │  open_engine.py                     │  │   │
│  │  │  websocket_handler │  │  app/ (brain, memory, vision,       │  │   │
│  │  │                     │  │   voice, automation, robot)        │  │   │
│  │  └─────────────────────┘  └─────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    LEGACY NODE SERVER (server.ts - 608 lines)       │   │
│  │  • Express + Vite middleware                                        │   │
│  │  • /api/chat, /api/chat-stream (Gemini/Groq/NVIDIA proxies)        │   │
│  │  • API keys in localStorage (SECURITY ISSUE)                        │   │
│  │  • TTS proxy via Pocket-TTS                                         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Dual Backend Architecture Problem

| Component | New (cici_os/) | Legacy (backend/) | Status |
|-----------|----------------|-------------------|--------|
| **Entry Point** | `cici_os/main.py` | `backend/main.py` | **Both exist** |
| **Kernel** | `CiciKernel` (15 agents) | `JARVISRouter` + `CiciKernel` | Duplicate |
| **Event Bus** | `EventBus` (async pub/sub) | None | New only |
| **Agents** | 15 modular agents | Monolithic router | New only |
| **WebSocket** | `/ws` (typed protocol) | `/ws` (legacy format) | Both running |
| **AI Engine** | Via agents (planned) | Direct in `ai.py` + server.ts | Legacy only |
| **Memory** | SQLite + ChromaDB (planned) | JSON file (`memory_db.json`) | Legacy only |
| **Voice** | Planned (Porcupine+Silero+Whisper+Kokoro) | Browser-only STT/TTS | Neither complete |

---

## 3. FILE INVENTORY

### 3.1 Root Configuration Files

| File | Lines | Purpose |
|------|-------|---------|
| `package.json` | 53 | Root workspace: Electron, Vite, build scripts |
| `frontend/package.json` | 27 | React frontend deps (Zustand, lucide-react, Tailwind) |
| `tsconfig.json` | - | TypeScript config (root) |
| `vite.config.ts` | - | Vite config (root) |
| `electron-builder.json` | 44 | Electron build: NSIS + portable, extraResources for backend |
| `server.ts` | 608 | **Legacy** Node.js Express + AI proxy server |
| `index.html` | - | Root HTML (legacy) |
| `ARCHITECTURE.md` | 484 | Architecture audit & design doc |
| `MIGRATION_PLAN.md` | 693 | Detailed 10-week migration plan |
| `config/default.json` | 48 | Runtime configuration (ports, paths, voice, memory) |
| `.env` / `.env.example` | - | Environment variables |

### 3.2 Electron Shell

| File | Lines | Purpose |
|------|-------|---------|
| `electron/main.ts` | 204 | Main process: window, tray, Python spawn, auto-updater, IPC |
| `electron/preload.ts` | 13 | Context bridge: `ciciDesktop` API (status, restart, auto-start) |

### 3.3 Frontend (NEW - Vite + React 19)

| File | Lines | Purpose |
|------|-------|---------|
| `frontend/src/main.tsx` | 10 | Entry point |
| `frontend/src/App.tsx` | 151 | **Thin orchestrator** - tabs, layout, boot screen |
| `frontend/src/index.css` | - | Tailwind + custom styles |
| `frontend/src/stores/useCiciStore.ts` | **MISSING** | Zustand store (planned) |
| `frontend/src/hooks/useWebSocket.ts` | **MISSING** | WS connection hook (planned) |
| `frontend/src/components/` | **EMPTY** | Components extracted from legacy App.tsx |

### 3.4 Legacy Frontend (src/ - 8,680 lines - TO BE DELETED)

| File | Lines | Purpose |
|------|-------|---------|
| `src/App.tsx` | **8,680** | **Monolithic** - all UI, state, voice, vision, automation |
| `src/main.tsx` | - | Legacy entry |
| `src/types.ts` | - | TypeScript types |
| `src/vision/AIEye.tsx` | - | Vision components |
| `src/vision/VisionLearner.tsx` | - | Vision learning |
| `src/voice/*.ts` | 26 files | Voice pipeline (browser-based) |
| `src/brain/SkillEngine.tsx` | - | Self-learning skills |
| `src/brain/SkillExecutor.tsx` | - | Skill execution |
| `src/brain/SkillTrainer.tsx` | - | Skill training UI |
| `src/automation/automationEngine.ts` | - | Automation |
| `src/emotion/emotionEngine.ts` | - | Emotion system |
| `src/memory/MemoryManager.ts` | - | Frontend memory |
| `src/data/pythonCodeMap.ts` | - | Code snippets |

### 3.5 Python Backend - NEW Architecture (cici_os/)

```
backend/cici_os/
├── main.py                    (221 lines) - FastAPI + WebSocket + ConnectionManager
├── kernel.py                  (57 lines)  - CiciKernel: registers 15 agents
├── event_bus.py               (70 lines)  - Async pub/sub with request/response
├── agent_manager.py           (102 lines) - Agent registry + routing
├── task_router.py             (34 lines)  - Sequential intent → execution
├── events.py                  (67 lines)  - Event dataclasses + WS types
├── config.py                  - Pydantic settings (MISSING - planned)
├── websocket_handler.py       - WS protocol handler (MISSING - planned)
├── logging_config.py          - Structured logging (MISSING - planned)
├── security.py                - Keyring + validation (MISSING - planned)
├── plugin_loader.py           - Dynamic plugins (MISSING - planned)
├── agents/
│   ├── __init__.py            (exports all agents)
│   ├── base.py                (59 lines)  - BaseAgent abstract class
│   ├── chief_agent.py         (26 lines)  - Orchestrator
│   ├── intent_agent.py        (83 lines)  - Regex intent classification
│   ├── desktop_agent.py       (209 lines) - App/folder launcher (Windows)
│   ├── browser_agent.py       (43 lines)  - Web navigation + search
│   ├── system_agent.py        (7,687 lines) - Telemetry, battery, CPU, RAM
│   ├── weather_agent.py       (2,535 lines) - Weather API
│   ├── news_agent.py          (2,430 lines) - News RSS
│   ├── calendar_agent.py      (1,901 lines) - Google Calendar
│   ├── email_agent.py         (2,403 lines) - Gmail API
│   ├── github_agent.py        (1,977 lines) - GitHub API
│   ├── spotify_agent.py       (1,804 lines) - Spotify Web API
│   ├── robot_agent.py         (4,436 lines) - ESP32 serial control
│   ├── vision_agent.py        (7,886 lines) - Camera + OpenCV + MediaPipe
│   ├── learning_agent.py      (5,075 lines) - Self-learning skills
│   ├── plugin_agent.py        (5,976 lines) - Plugin management
│   └── response_agent.py      (3,771 lines) - Output formatting
├── voice/                     - **MISSING** (planned: wake_word, vad, stt, tts)
├── memory/                    - **MISSING** (planned: sqlite, chroma, conversation, skill)
├── vision/                    - **MISSING** (planned: camera, face, hand, gesture, screen)
├── automation/                - **MISSING** (planned: open_engine, keyboard, mouse, recorder)
└── services/                  - **MISSING** (planned: weather, news, search, calendar)
```

### 3.6 Python Backend - LEGACY (backend/ - TO BE DELETED)

| File | Lines | Purpose |
|------|-------|---------|
| `backend/main.py` | 230 | Legacy FastAPI + WebSocket + JARVISRouter fallback |
| `backend/router.py` | 92 | JARVISRouter: 7-step pipeline (intent → open → automation → AI) |
| `backend/ai.py` | 56 | Gemini client (duplicate of server.ts) |
| `backend/memory.py` | 42 | JSON file memory (localStorage duplicate) |
| `backend/automation.py` | - | Automation manager |
| `backend/open_engine.py` | 8,525 | **Massive** OpenAnythingEngine + alias.json |
| `backend/utils.py` | 814 | Logging, telemetry helpers |
| `backend/app/brain/Brain.py` | 6,531 | Monolithic brain (duplicate logic) |
| `backend/app/brain/DecisionEngine.py` | 1,963 | Decision making |
| `backend/app/brain/Planner.py` | 1,559 | Planning |
| `backend/app/brain/FastResponsePipeline.py` | 4,810 | Fast response |
| `backend/app/memory/ChromaMemory.py` | 5,126 | ChromaDB (partial) |
| `backend/app/memory/WorkingMemory.py` | 1,225 | Working memory |
| `backend/app/vision/VisionEngine.py` | 2,439 | Vision (mock) |
| `backend/app/voice/SpeechToText.py` | 1,773 | STT (browser proxy) |
| `backend/app/voice/TextToSpeech.py` | 2,454 | TTS (browser proxy) |
| `backend/app/automation/OpenAnythingEngine.py` | 8,899 | Duplicate of open_engine.py |
| `backend/app/automation/SystemAutomation.py` | 3,503 | System automation |
| `backend/app/robot/RobotControl.py` | 2,952 | Robot serial control |

### 3.7 Shared Types

| File | Purpose |
|------|---------|
| `shared/types/protocol.ts` | TypeScript WS message types (99 lines) |
| `shared/types/protocol.py` | Python WS message types (129 lines) |

### 3.8 Build & Distribution

| File | Purpose |
|------|---------|
| `backend/cici-backend.spec` | 113 lines - PyInstaller spec for backend bundling |
| `scripts/` | **MISSING** - Build scripts (planned: build-windows.bat, package-python.bat) |
| `assets/` | Icons, sounds, fonts (exists but empty) |

---

## 4. INTEGRATION POINTS

### 4.1 Frontend ↔ Electron (IPC)

```
Frontend (React)                    Electron Main
─────────────────                   ──────────────
window.ciciDesktop.getBackendStatus()  →  ipcMain.handle("cici:get-backend-status")
window.ciciDesktop.restartBackend()    →  ipcMain.handle("cici:restart-backend")
window.ciciDesktop.setLoginStartup()   →  ipcMain.handle("cici:set-login-startup")
window.ciciDesktop.getLoginStartup()   →  ipcMain.handle("cici:get-login-startup")
window.ciciDesktop.onListeningChange() →  ipcRenderer.on("cici:listening")
```

**Preload exposes:** `ciciDesktop` API only (contextIsolation: true, sandbox: false)

### 4.2 Electron ↔ Python Backend (Subprocess + WebSocket)

```
Electron Main                          Python Backend
─────────────────                      ────────────────
spawn("python", ["-m", "uvicorn",          uvicorn.run("main:app", port=8000)
  "backend.main:app", "--port", "8000"])
                                    
stdout/stderr → logs/backend.log
                                    
Health check: fetch("http://127.0.0.1:8000/api/status")
    │
    ▼ (after healthy)
Frontend WebSocket: ws://127.0.0.1:8000/ws
```

**Current Issues:**
- Electron spawns Python but **no health check before WS connect** (race condition)
- Restart on crash: fixed 1.5s delay (no exponential backoff)
- Legacy `backend/main.py` AND new `cici_os/main.py` both exist - unclear which runs

### 4.3 Frontend ↔ Python Backend (WebSocket Protocol)

**Shared Protocol** (`shared/types/protocol.ts` ↔ `shared/types/protocol.py`):

```typescript
// Frontend → Backend
WSCommand: {
  type: 'voice_input' | 'text_input' | 'camera_frame' | 'system_command' | 'interrupt' | 'ping'
  payload: Record<string, unknown>
  requestId: string
  timestamp: number
}

// Backend → Frontend  
WSResponse: {
  type: 'state_update' | 'speech_chunk' | 'speech_start' | 'speech_end' 
       | 'emotion_update' | 'automation_event' | 'error' | 'telemetry'
       | 'system_status' | 'status' | 'vision_analytics' | 'robot_status'
  payload: Record<string, unknown>
  requestId: string
  timestamp: number
}
```

**Current Mismatch:** Legacy backend (`backend/main.py`) uses different message types:
- In: `speech_input`, `vision_frame`, `robot_command`
- Out: `system_status`, `status`, `speech_output`, `automation_event`, `vision_analytics`, `robot_status`

### 4.4 Legacy Node Server ↔ Frontend (HTTP/SSE)

```
Frontend (legacy App.tsx)          server.ts (Express)
─────────────────────────          ──────────────────
POST /api/chat         →    Gemini / Groq / NVIDIA proxy
POST /api/chat-stream  →    SSE streaming from AI APIs
GET  /api/keys-status  →    Check which API keys configured
POST /api/tts          →    Pocket-TTS proxy
```

**Security Issue:** API keys sent via headers `x-gemini-api-key`, `x-groq-api-key`, `x-nvidia-api-key` from frontend localStorage.

---

## 5. EXISTING FEATURES - STATUS MATRIX

| Feature | Legacy (src/) | New Frontend | New Backend (cici_os) | Legacy Backend | Status |
|---------|---------------|--------------|----------------------|----------------|--------|
| **Chat UI** | ✅ Full | ✅ ChatPanel | ❌ No AI agent | ✅ /api/chat | **Partial** |
| **Voice STT** | ✅ Browser Web Speech | ❌ | ❌ Planned | ❌ | **Legacy only** |
| **Voice TTS** | ✅ Browser SpeechSynthesis | ❌ | ❌ Planned | ❌ | **Legacy only** |
| **Wake Word** | ✅ Browser (crude) | ❌ | ❌ Planned (Porcupine) | ❌ | **Legacy only** |
| **VAD** | ❌ | ❌ | ❌ Planned (Silero) | ❌ | **Missing** |
| **Open Apps** | ✅ Hardcoded aliases | ❌ | ✅ DesktopAgent | ✅ OpenEngine | **Both** |
| **Open Websites** | ✅ | ❌ | ✅ BrowserAgent | ✅ OpenEngine | **Both** |
| **Search** | ✅ | ❌ | ✅ BrowserAgent.search | ✅ OpenEngine | **Both** |
| **Weather** | ✅ Dashboard | ❌ | ✅ WeatherAgent | ❌ | **Backend only** |
| **News** | ✅ Dashboard | ❌ | ✅ NewsAgent | ❌ | **Backend only** |
| **Calendar** | ✅ Dashboard | ❌ | ✅ CalendarAgent | ❌ | **Backend only** |
| **Email** | ✅ Dashboard | ❌ | ✅ EmailAgent | ❌ | **Backend only** |
| **GitHub** | ✅ Dashboard | ❌ | ✅ GitHubAgent | ❌ | **Backend only** |
| **Spotify** | ✅ Dashboard | ❌ | ✅ SpotifyAgent | ❌ | **Backend only** |
| **System Telemetry** | ✅ Dashboard | ❌ | ✅ SystemAgent | ✅ utils.py | **Both** |
| **Robot Control** | ✅ Vision/Serial | ❌ | ✅ RobotAgent | ✅ RobotControl | **Both** |
| **Vision (Camera)** | ✅ Simulated | ❌ | ✅ VisionAgent (OpenCV) | ❌ | **Backend only** |
| **Face Detection** | ❌ | ❌ | ✅ MediaPipe Face Mesh | ❌ | **Backend only** |
| **Hand/Gesture** | ❌ | ❌ | ✅ MediaPipe Hands | ❌ | **Backend only** |
| **Self-Learning** | ✅ SkillEngine | ❌ | ✅ LearningAgent | ❌ | **Backend only** |
| **Memory (Chat)** | ✅ localStorage | ❌ | ❌ Planned (SQLite) | ✅ JSON file | **Fragmented** |
| **Memory (Semantic)** | ❌ | ❌ | ❌ Planned (ChromaDB) | ✅ Partial | **Backend only** |
| **Automation Macros** | ✅ SkillExecutor | ❌ | ❌ Planned | ✅ Partial | **Fragmented** |
| **Settings UI** | ✅ Full (1200 lines) | ✅ SettingsPanel | ❌ | ✅ /api/settings | **Partial** |
| **API Key Storage** | ❌ localStorage (CRITICAL) | ❌ | ❌ Planned (keyring) | ❌ | **SECURITY BUG** |
| **System Tray** | ❌ | ❌ | ❌ | ❌ | **Electron only** |
| **Auto-Start** | ❌ | ❌ | ❌ | ❌ | **Electron IPC only** |
| **Auto-Update** | ❌ | ❌ | ❌ | ❌ | **Configured, no publisher** |

### 5.1 What Works (End-to-End)

1. **Electron launches** → spawns Python backend → creates window → shows tray
2. **Legacy frontend** (src/App.tsx) → connects to Node server (server.ts) → AI chat works
3. **Open apps/websites** → works via legacy OpenEngine or new DesktopAgent
4. **System telemetry** → works via SystemAgent or legacy utils.py
5. **Robot serial** → works via RobotAgent or legacy RobotControl

### 5.2 What's Partially Implemented

1. **New React frontend** - Structure exists but components are empty/stubs
2. **New Python backend** - Agents registered but WebSocket handler uses legacy message format
3. **WebSocket protocol** - Types defined but not fully implemented on either side
4. **Voice pipeline** - Only browser-based in legacy; Python pipeline is planned but missing

### 5.3 What's Missing (Critical Path)

1. **Zustand store** - Not created
2. **useWebSocket hook** - Not created  
3. **Frontend components** - All empty directories
4. **Voice agents** - No wake_word_engine, vad_engine, stt_engine, tts_engine
5. **Memory agents** - No sqlite_store, chroma_store, conversation_store, skill_store
6. **Vision pipeline** - Camera stream exists in agent but not standalone modules
7. **Automation engine** - No open_engine, keyboard, mouse, recorder modules
8. **Security** - No keyring integration, no input validation
9. **Build scripts** - No build-windows.bat, package-python.bat
10. **Health checks** - No `/api/status` polling before WS connect

---

## 6. TECHNICAL DEBT & SECURITY VULNERABILITIES

### 6.1 Critical Security Issues

| # | Issue | Location | Severity |
|---|-------|----------|----------|
| 1 | **API keys in localStorage** | `src/App.tsx:267-269` (customGroqKey, customGeminiKey, customNvidiaKey) | **CRITICAL** |
| 2 | **API keys sent in HTTP headers** | `server.ts:424-426` (x-gemini-api-key, etc.) | **CRITICAL** |
| 3 | **No input validation on command execution** | `backend/router.py:85-176`, `desktop_agent.py` | **HIGH** |
| 4 | **CORS allow all origins** | `cici_os/main.py:43-49`, `backend/main.py:38-44` | **MEDIUM** |
| 5 | **No command allowlist/sandbox** | `desktop_agent.py` executes arbitrary `subprocess.Popen` | **HIGH** |
| 6 | **Electron sandbox disabled** | `electron/main.ts:57` (`sandbox: false`) | **MEDIUM** |
| 7 | **No CSP headers** | Not configured in Electron | **MEDIUM** |

### 6.2 Architecture Anti-Patterns

| # | Anti-Pattern | Location | Impact |
|---|--------------|----------|--------|
| 1 | **Monolithic 8,680-line App.tsx** | `src/App.tsx` | Unmaintainable, slow builds, massive re-renders |
| 2 | **200+ useState in single component** | `src/App.tsx` | No state management, prop drilling |
| 3 | **Duplicate AI clients** | `server.ts` + `backend/ai.py` + `backend/app/brain/` | 3x Gemini clients, inconsistent prompts |
| 4 | **Duplicate automation logic** | `open_engine.py` + `backend/app/automation/OpenAnythingEngine.py` | 8,500 lines duplicated |
| 5 | **Duplicate brain logic** | `Brain.py`, `DecisionEngine.py`, `Planner.py`, `FastResponsePipeline.py` | 15,000+ lines of overlapping code |
| 6 | **Two backends running** | `backend/main.py` + `cici_os/main.py` | Port conflicts, confusion |
| 7 | **localStorage for everything** | `src/App.tsx` (chat, memory, settings, keys) | No persistence strategy, security risk |
| 8 | **No event bus in legacy** | `backend/router.py` direct calls | Tight coupling, no multi-agent |
| 9 | **Browser-only voice** | `src/voice/*.ts` | No wake word, no VAD, no streaming |
| 10 | **Mock vision** | `src/vision/`, `backend/app/vision/VisionEngine.py` | No real OpenCV/MediaPipe |

### 6.3 Code Quality Issues

| Issue | Files Affected |
|-------|----------------|
| **Hardcoded paths** | `desktop_agent.py` (C:\Program Files, AppData), `open_engine.py` |
| **No error boundaries** | React components |
| **No TypeScript strict mode** | `tsconfig.json` not checked |
| **Console.log in production** | `server.ts`, `backend/*.py` |
| **Blocking I/O in async** | `desktop_agent.py` uses `os.walk` synchronously |
| **No dependency injection** | Agents instantiate services directly |
| **Magic strings for events** | `events.py` types but agents use raw strings |
| **No unit tests** | Zero test files found |
| **No CI/CD** | No GitHub Actions workflows |

---

## 7. DEPENDENCIES

### 7.1 Root package.json (Electron + Build)

```json
{
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.1.14",
    "@vitejs/plugin-react": "^5.0.4",
    "dotenv": "^17.2.3",
    "electron-updater": "^6.6.2",
    "express": "^4.21.2",
    "groq-sdk": "^1.3.0",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "openai": "^6.45.0",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "vite": "^6.2.3"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "autoprefixer": "^10.4.21",
    "concurrently": "^9.2.1",
    "electron": "^43.1.0",
    "electron-builder": "^26.0.12",
    "esbuild": "^0.25.0",
    "tailwindcss": "^4.1.14",
    "tsx": "^4.21.0",
    "typescript": "~5.8.2",
    "vite": "^6.2.3",
    "wait-on": "^8.0.4"
  }
}
```

### 7.2 Frontend package.json

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.4.0",
    "lucide-react": "^0.294.0",
    "clsx": "^2.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "autoprefixer": "^10.4.16",
    "tailwindcss": "^3.3.0",
    "postcss": "^8.4.32"
  }
}
```

**Note:** Frontend uses React 18, root uses React 19 - **version mismatch**.

### 7.3 Python Requirements (backend/requirements.txt)

```
fastapi>=0.110.0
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
httpx>=0.27.0
feedparser>=6.0.11
mss>=9.0.1
keyring>=25.0.0
porcupine>=3.0.0
onnxruntime>=1.18.0
kokoro>=0.1.0
piper-tts>=1.0.0
```

**Missing from requirements but in PyInstaller spec:**
- `google-genai` (in requirements)
- `kokoro`, `piper-tts` (likely not on PyPI with those names)
- `porcupine` (requires Picovoice SDK, not public PyPI)

---

## 8. MIGRATION READINESS ASSESSMENT

### 8.1 Completed (Per MIGRATION_PLAN.md)

- [x] Architecture audit (ARCHITECTURE.md)
- [x] Migration plan (MIGRATION_PLAN.md)
- [x] New folder structure created (frontend/, electron/, cici_os/)
- [x] Shared protocol types (TypeScript + Python)
- [x] Electron main process with Python spawn
- [x] New backend kernel with 15 agents registered
- [x] Event bus + agent manager + task router
- [x] Core agents: Chief, Intent, Desktop, Browser, System, Weather, News, Calendar, Email, GitHub, Spotify, Robot, Vision, Learning, Plugin, Response

### 8.2 In Progress / Partially Done

- [ ] Frontend componentization (App.tsx is thin but components are empty)
- [ ] Zustand store (missing)
- [ ] WebSocket hook (missing)
- [ ] WebSocket protocol alignment (backend uses legacy message format)

### 8.3 Not Started (Critical Path)

| Phase | Component | Effort |
|-------|-----------|--------|
| **Phase 1** | Backend config.py, logging_config.py, security.py | Medium |
| **Phase 1** | WebSocket handler with typed protocol | High |
| **Phase 1** | Electron health check before WS connect | Medium |
| **Phase 2** | Zustand store + useWebSocket hook | High |
| **Phase 2** | 8 frontend components extraction | High |
| **Phase 2** | API key migration to keyring | Critical |
| **Phase 3** | Voice pipeline (4 engines + agent) | Very High |
| **Phase 4** | SQLite + ChromaDB memory | High |
| **Phase 5** | Vision pipeline modules | High |
| **Phase 5** | Automation modules | High |
| **Phase 6** | Plugin loader + sandbox | Medium |
| **Phase 7** | Electron hardening (CSP, sandbox, frameless) | Medium |
| **Phase 8** | PyInstaller + electron-builder + signing | High |
| **Phase 9** | Performance testing + optimization | Medium |

---

## 9. RECOMMENDED IMMEDIATE ACTIONS

### Priority 1: Security (Do First)
1. **Remove API keys from localStorage** - Implement keyring in Python backend
2. **Delete legacy server.ts** - Move AI proxy to Python backend
3. **Enable Electron sandbox + CSP** - Fix `electron/main.ts:57`

### Priority 2: Unify Backend (Do Second)
1. **Delete `backend/` legacy folder** - Keep only `cici_os/`
2. **Fix Electron to spawn `cici_os/main.py`** - Update `getBundledBackendPath()`
3. **Align WebSocket protocol** - Use shared/types in both frontend/backend

### Priority 3: Frontend Foundation (Do Third)
1. **Create Zustand store** (`frontend/src/stores/useCiciStore.ts`)
2. **Create useWebSocket hook** (`frontend/src/hooks/useWebSocket.ts`)
3. **Extract 8 components** from legacy App.tsx
4. **Delete `src/` legacy folder** after migration

### Priority 4: Voice & Memory (Parallel)
1. **Implement voice agents** (wake_word, vad, stt, tts engines)
2. **Implement memory agents** (sqlite_store, chroma_store)

---

## 10. FILE STRUCTURE SUMMARY

```
cici/
├── .agents/                    # Agent configs
├── assets/                     # Icons, sounds, fonts (empty)
├── backend/
│   ├── app/                    # LEGACY - DELETE
│   │   ├── automation/
│   │   ├── brain/
│   │   ├── memory/
│   │   ├── robot/
│   │   ├── vision/
│   │   └── voice/
│   ├── backend/                # Build artifacts
│   ├── cici_os/                # NEW BACKEND (keep)
│   │   ├── agents/ (15 agents)
│   │   ├── main.py
│   │   ├── kernel.py
│   │   ├── event_bus.py
│   │   ├── agent_manager.py
│   │   ├── task_router.py
│   │   └── events.py
│   ├── logs/
│   ├── plugins/
│   ├── ai.py                   # LEGACY - DELETE
│   ├── automation.py           # LEGACY - DELETE
│   ├── memory.py               # LEGACY - DELETE
│   ├── open_engine.py          # LEGACY - DELETE
│   ├── router.py               # LEGACY - DELETE
│   ├── main.py                 # LEGACY - DELETE
│   ├── requirements.txt
│   └── cici-backend.spec
├── build/                      # Build artifacts
├── config/
│   └── default.json
├── dist/                       # Vite build output
├── dist-electron/              # esbuild output
├── electron/
│   ├── main.ts
│   └── preload.ts
├── frontend/                   # NEW FRONTEND (keep)
│   ├── src/
│   │   ├── components/ (EMPTY)
│   │   ├── hooks/ (EMPTY)
│   │   ├── services/ (EMPTY)
│   │   ├── stores/ (EMPTY)
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx (151 lines)
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.ts
├── logs/
├── node_modules/
├── plugins/
├── release/                    # electron-builder output
├── shared/
│   └── types/
│       ├── protocol.ts
│       └── protocol.py
├── src/                        # LEGACY FRONTEND - DELETE
│   ├── automation/
│   ├── brain/
│   ├── data/
│   ├── emotion/
│   ├── memory/
│   ├── vision/
│   ├── voice/ (26 files)
│   ├── App.tsx (8,680 lines)
│   ├── main.tsx
│   ├── index.css
│   └── types.ts
├── ARCHITECTURE.md
├── MIGRATION_PLAN.md
├── electron-builder.json
├── package.json
├── server.ts                   # LEGACY NODE SERVER - DELETE
├── tsconfig.json
├── vite.config.ts
└── index.html
```

---

## 11. CONCLUSION

The CICI OS repository is in a **transitional state** with two parallel architectures:

1. **Legacy** (fully functional but deeply flawed): Monolithic React + Node proxy + duplicate Python backend + browser-only voice + localStorage everything
2. **New** (architecturally sound but incomplete): Modular React + Electron + Event-driven Python multi-agent + typed WebSocket + planned local voice/memory

**Critical blockers to production:**
- Security: API keys in localStorage (exploitable)
- Architecture: Two backends, two frontends, duplicate logic
- Voice: No local pipeline (wake word, VAD, streaming STT/TTS)
- Memory: No persistent semantic memory (SQLite + ChromaDB)
- Build: No working installer pipeline

**Estimated effort to production:** 8-10 weeks per MIGRATION_PLAN.md, assuming 1-2 engineers full-time.

The new architecture (cici_os agents, event bus, typed protocol) is well-designed and ~40% implemented. The main work is completing the missing agents (voice, memory, vision, automation), wiring the frontend (Zustand + WebSocket), and hardening the Electron build.