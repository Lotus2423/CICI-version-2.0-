# CICI OS - Detailed Migration Plan

**Project:** CICI OS (JARVIS 2026)  
**Version:** 3.0.0  
**Status:** Production Refactor - Implementation Phase  
**Date:** 2026-07-11

---

## 1. MIGRATION STRATEGY

### 1.1 Approach: Incremental Migration with Backward Compatibility

- **Never break existing features** - Legacy frontend must work throughout migration
- **Parallel run** - New backend runs alongside legacy, switch incrementally
- **Feature flags** - Toggle between legacy/new implementations per feature
- **Data migration** - Migrate localStorage → SQLite/ChromaDB on first launch

### 1.2 Phase Dependencies

```
Phase 1: Foundation (Backend Core) ─────────────────────────────────┐
                                                                      │
Phase 2: Frontend Foundation ────────────────────────────────────────┤
                                                                      │
Phase 3: Voice Pipeline ◄────────────────────────────────────────────┤
                                                                      │
Phase 4: Memory System ◄─────────────────────────────────────────────┤
                                                                      │
Phase 5: Vision & Automation ◄───────────────────────────────────────┤
                                                                      │
Phase 6: Live Services & Plugins ◄───────────────────────────────────┤
                                                                      │
Phase 7: Desktop Polish (Electron hardening) ◄───────────────────────┤
                                                                      │
Phase 8: Build & Distribution ◄──────────────────────────────────────┤
                                                                      │
Phase 9: Testing & Optimization ◄────────────────────────────────────┘
```

---

## 2. PHASE 1: BACKEND FOUNDATION (Week 1-2)

**Goal:** Working Python backend with event bus, agents, WebSocket; Electron spawns Python with health checks.

### 2.1 Backend Core Files (Create/Complete)

| File | Status | Description |
|------|--------|-------------|
| `backend/cici_os/config.py` | ❌ MISSING | Pydantic settings from `config/default.json` + env |
| `backend/cici_os/logging_config.py` | ❌ MISSING | Structured logging with rotation |
| `backend/cici_os/security.py` | ❌ MISSING | Keyring integration, input validation, command allowlist |
| `backend/cici_os/websocket_handler.py` | ❌ MISSING | Typed WS protocol handler using shared types |
| `backend/cici_os/plugin_loader.py` | ❌ MISSING | Dynamic plugin loading from `plugins/` |
| `backend/cici_os/main.py` | 🔄 PARTIAL | Needs: config, logging, security, WS handler integration |

### 2.2 Agent Implementation (Complete Missing)

| Agent | File | Status | Priority |
|-------|------|--------|----------|
| Voice Agent | `backend/cici_os/agents/voice_agent.py` | ❌ MISSING | **CRITICAL** |
| Memory Agent | `backend/cici_os/agents/memory_agent.py` | ❌ MISSING | **CRITICAL** |
| Automation Agent | `backend/cici_os/agents/automation_agent.py` | ❌ MISSING | **CRITICAL** |

### 2.3 Voice Pipeline Modules (Create)

```
backend/cici_os/voice/
├── __init__.py
├── wake_word_engine.py    # Porcupine or custom
├── vad_engine.py          # Silero VAD (exists - enhance)
├── stt_engine.py          # Faster Whisper streaming
├── tts_engine.py          # Kokoro / Piper TTS
└── speech_cleaner.py      # Text normalization (exists - enhance)
```

### 2.4 Memory Pipeline Modules (Create)

```
backend/cici_os/memory/
├── __init__.py
├── sqlite_store.py        # Exists - enhance
├── chroma_store.py        # Exists - enhance
├── conversation_store.py  # ❌ MISSING
└── skill_store.py         # ❌ MISSING
```

### 2.5 Vision Pipeline Modules (Create)

```
backend/cici_os/vision/
├── __init__.py
├── camera_stream.py       # OpenCV capture
├── face_detector.py       # MediaPipe Face Mesh
├── hand_detector.py       # MediaPipe Hands
├── gesture_detector.py    # Wave, point, pinch detection
└── screen_analyzer.py     # OCR + screen understanding
```

### 2.6 Automation Pipeline Modules (Create)

```
backend/cici_os/automation/
├── __init__.py
├── open_engine.py         # Enhanced OpenAnythingEngine
├── keyboard.py            # PyAutoGUI key sequences
├── mouse.py               # PyAutoGUI mouse control
└── recorder.py            # Screen/mouse recording
```

### 2.7 Electron Integration (Fix)

| Issue | Fix |
|-------|-----|
| No health check before WS connect | Poll `/api/status` until healthy |
| Fixed 1.5s restart delay | Exponential backoff (1s, 2s, 4s, 8s, max 30s) |
| Spawns legacy `backend/main.py` | Spawn `cici_os/main.py` |
| No stdout/stderr rotation | Add log rotation (10MB, 5 files) |
| No graceful shutdown | SIGTERM → wait 5s → SIGKILL |

### 2.8 Deliverables (Phase 1 Complete When)

- [ ] `python -m backend.cici_os.main` starts FastAPI on :8000
- [ ] `ws://localhost:8000/ws` accepts connections with typed protocol
- [ ] EventBus publishes/subscribes events
- [ ] AgentManager routes `user.command` → `IntentAgent` → `DesktopAgent` → opens calculator
- [ ] Electron `npm run dev:desktop` spawns Python, shows window, tray works
- [ ] Health check: Electron polls `/api/status` before allowing WS connect
- [ ] Backend logs to `logs/backend.log` with rotation

---

## 3. PHASE 2: FRONTEND REFACTOR (Week 2-3)

**Goal:** Componentized React app with Zustand, WebSocket hook, no localStorage keys.

### 3.1 State Management

| File | Status | Description |
|------|--------|-------------|
| `frontend/src/stores/useCiciStore.ts` | ❌ MISSING | Zustand store - single source of truth |
| `frontend/src/stores/slices/*.ts` | ❌ MISSING | Store slices: ui, chat, voice, settings, memory, system |

**Store Structure:**
```typescript
interface CiciState {
  // UI State
  activeTab: TabId
  sidebarCollapsed: boolean
  isBooting: boolean
  bootProgress: number
  bootLog: string[]
  
  // Backend Connection
  backendStatus: 'disconnected' | 'connecting' | 'connected' | 'error'
  wsConnected: boolean
  
  // Chat
  chatHistory: ChatMessage[]
  streamingMessage: string | null
  isStreaming: boolean
  
  // Voice
  voiceState: 'idle' | 'wake_word' | 'vad_listening' | 'stt_streaming' | 'processing' | 'tts_streaming'
  listeningEnabled: boolean
  wakeWordDetected: boolean
  
  // Settings (synced from backend)
  settings: Settings
  
  // System
  telemetry: TelemetryData
  
  // Memory
  memories: MemoryNode[]
  skills: Skill[]
  
  // Actions
  setActiveTab: (tab: TabId) => void
  toggleSidebar: () => void
  addBootLog: (log: string) => void
  setBootProgress: (progress: number) => void
  setBackendStatus: (status: BackendStatus) => void
  addMessage: (msg: ChatMessage) => void
  updateStreamingMessage: (text: string) => void
  setVoiceState: (state: VoiceState) => void
  setListeningEnabled: (enabled: boolean) => void
  setSettings: (settings: Settings) => void
  setTelemetry: (telemetry: TelemetryData) => void
  addMemory: (memory: MemoryNode) => void
  addSkill: (skill: Skill) => void
}
```

### 3.2 WebSocket Service

| File | Status | Description |
|------|--------|-------------|
| `frontend/src/services/wsService.ts` | ❌ MISSING | Singleton WS manager with auto-reconnect |
| `frontend/src/hooks/useWebSocket.ts` | ❌ MISSING | React hook for WS connection |

**WS Service Features:**
- Auto-reconnect with exponential backoff
- Message queue for offline sends
- Event emitter for incoming messages
- Typed send/receive using shared protocol
- Heartbeat/ping-pong for connection health

### 3.3 Voice Hook

| File | Status | Description |
|------|--------|-------------|
| `frontend/src/hooks/useVoiceState.ts` | ❌ MISSING | Voice state machine hook |

**Voice State Machine:**
```
idle → wake_word → vad_listening → stt_streaming → processing → tts_streaming → idle
                ↑_______________________________|
                |         Interruption         |
                └──────────────────────────────┘
```

### 3.4 Frontend Components (Extract from Legacy App.tsx)

| Component | Source Lines | Responsibility |
|-----------|--------------|----------------|
| `CoreOrb.tsx` | ~500 | Animated blob + eyes + emotion |
| `AIEyes.tsx` | ~200 | Eye tracking, blink, gaze |
| `ChatPanel.tsx` | ~800 | Message list, input, streaming |
| `VoicePanel.tsx` | ~600 | Waveform, mic, wake word, TTS queue |
| `SettingsPanel.tsx` | ~1200 | All settings tabs |
| `MemoryPanel.tsx` | ~400 | Graph visualization |
| `Dashboard.tsx` | ~500 | System metrics, quick actions |
| `Sidebar.tsx` | ~300 | Navigation sidebar |

### 3.5 App.tsx Slimming

- Reduce to <200 lines: providers, routing, layout only
- Remove all `useState` → use store
- Remove all localStorage API key handling

### 3.6 Security: API Key Migration

| Step | Action |
|------|--------|
| 1 | Backend reads keys from OS keychain (Windows Credential Manager via `keyring`) |
| 2 | Settings UI: "Set API Key" → secure input → stores in keychain |
| 3 | Frontend never sees keys |
| 4 | On first launch: read localStorage keys → write to keychain → delete from localStorage |

### 3.7 Deliverables (Phase 2 Complete When)

- [ ] Frontend builds independently (`cd frontend && npm run build`)
- [ ] `useCiciStore` manages all state
- [ ] `useWebSocket` connects to Python backend
- [ ] All 8 components render without errors
- [ ] Settings panel saves to backend (not localStorage)
- [ ] API keys migrated to keychain, removed from localStorage

---

## 4. PHASE 3: VOICE PIPELINE (Week 3-4)

**Goal:** Local streaming voice (wake word → VAD → STT → LLM → TTS) all in Python.

### 4.1 Voice Agent Architecture

```
VoiceAgent (orchestrator)
├── WakeWordEngine (Porcupine or custom)
├── VADEngine (Silero VAD ONNX)
├── STTEngine (Faster Whisper streaming)
├── TTSEngine (Kokoro/Piper streaming)
└── SpeechCleaner (text normalization)
```

### 4.2 Implementation

| File | Description |
|------|-------------|
| `backend/cici_os/voice/wake_word_engine.py` | Porcupine integration (custom keyword "Hey CICI") |
| `backend/cici_os/voice/vad_engine.py` | Silero VAD (ONNX Runtime) - enhance existing |
| `backend/cici_os/voice/stt_engine.py` | Faster Whisper streaming (chunked audio) |
| `backend/cici_os/voice/tts_engine.py` | Kokoro TTS streaming (audio chunks via WS) |
| `backend/cici_os/voice/speech_cleaner.py` | Remove markdown, emojis, URLs for TTS |
| `backend/cici_os/agents/voice_agent.py` | Coordinates pipeline, emits WS events |

### 4.3 Audio I/O

- `sounddevice` for microphone input (48kHz → 16kHz resample)
- Stream audio chunks via WebSocket (binary frames)
- Frontend: AudioWorklet for playback (low latency)

### 4.4 Interruption Handling

- User speech during TTS → cancel TTS, process new input
- VAD detects speech → interrupt signal to voice agent

### 4.5 Deliverables (Phase 3 Complete When)

- [ ] "Hey CICI" detected by Porcupine → `voice_agent` emits `wake_word_detected`
- [ ] VAD triggers on speech → STT streams tokens → WS `speech_chunk`
- [ ] LLM response → TTS streams audio chunks → Frontend plays via AudioWorklet
- [ ] Interruption works (speak during TTS → cancels TTS, processes new input)
- [ ] Voice latency < 2s (wake word → first TTS chunk)

---

## 5. PHASE 4: MEMORY & KNOWLEDGE (Week 4-5)

**Goal:** Persistent, queryable memory with semantic search.

### 5.1 SQLite Store (Enhance Existing)

| Table | Purpose |
|-------|---------|
| `conversations` | Chat history (role, content, timestamp, metadata) |
| `facts` | Key-value facts (key, value, category, confidence, updated_at) |
| `preferences` | User preferences (key, value, updated_at) |
| `skills` | Learned automations (trigger, name, steps, created_at, use_count) |
| `automations` | Recorded macros (name, description, steps, created_at) |

### 5.2 ChromaDB Store (Enhance Existing)

| Collection | Purpose |
|------------|---------|
| `conversations` | Vector embeddings for semantic chat search |
| `documents` | Document embeddings |
| `code_snippets` | Code embeddings |

**Embedding Model:** `sentence-transformers/all-MiniLM-L6-v2` (local)

### 5.3 Memory Agent

| File | Description |
|------|-------------|
| `backend/cici_os/agents/memory_agent.py` | Handles `memory.store`, `memory.recall`, `memory.search` |
| RAG integration | Provide relevant context to LLM |

### 5.4 Frontend

| Component | Description |
|-----------|-------------|
| `MemoryPanel.tsx` | Graph view (react-force-graph), search, CRUD |

### 5.5 Data Migration

- Read `backend/memory_db.json` → import to SQLite
- Read `localStorage.cici_memories` → import to ChromaDB
- Read `localStorage.cici_chat_history` → import to SQLite `conversations`

### 5.6 Deliverables (Phase 4 Complete When)

- [ ] SQLite stores conversations, facts, preferences, skills
- [ ] ChromaDB enables semantic search (<100ms)
- [ ] MemoryAgent handles store/recall/search via WS
- [ ] Frontend MemoryPanel shows graph, search works
- [ ] Data migrated from legacy stores

---

## 6. PHASE 5: VISION & AUTOMATION (Week 5-6)

### 6.1 Vision Pipeline

| Module | Description |
|--------|-------------|
| `camera_stream.py` | OpenCV capture (configurable device) |
| `face_detector.py` | MediaPipe Face Mesh |
| `hand_detector.py` | MediaPipe Hands (gesture recognition) |
| `gesture_detector.py` | Wave, point, pinch detection |
| `screen_analyzer.py` | OCR (Tesseract) + screen understanding |
| `vision_agent.py` | Routes `camera_frame` events |

### 6.2 Automation Engine

| Module | Description |
|--------|-------------|
| `open_engine.py` | Enhanced OpenAnythingEngine (Windows startfile, where, winget) |
| `keyboard.py` | PyAutoGUI key sequences |
| `mouse.py` | PyAutoGUI mouse control |
| `recorder.py` | Record/playback macros |
| `automation_agent.py` | Executes learned skills |

### 6.3 Self-Learning

| Module | Description |
|--------|-------------|
| `learning_agent.py` | Screen recording + OCR + action inference |
| Permission prompt | Before recording |
| Skill serialization | To SQLite |

### 6.4 Deliverables (Phase 5 Complete When)

- [ ] Camera stream works, face/hand detection runs
- [ ] Wave gesture detected → triggers action
- [ ] "Open Chrome" → <500ms via OpenEngine
- [ ] Self-learning: observe → generate macro → save → replay

---

## 7. PHASE 6: LIVE FEATURES & PLUGINS (Week 6-7)

### 7.1 External Service Agents

| Agent | Service |
|-------|---------|
| `weather_agent.py` | OpenWeatherMap / wttr.in |
| `news_agent.py` | RSS / NewsAPI |
| `calendar_agent.py` | Google Calendar API (OAuth) |
| `email_agent.py` | Gmail API (OAuth) |
| `github_agent.py` | GitHub REST/GraphQL |
| `spotify_agent.py` | Spotify Web API |
| `system_agent.py` | Enhanced (battery, network, disk, processes) |

### 7.2 Plugin System

| File | Description |
|------|-------------|
| `plugin_loader.py` | Dynamic import from `plugins/` |
| Plugin manifest | `plugin.json` (name, version, entry_point, permissions) |
| Sandbox | Restricted imports, no FS/network without permission |
| Frontend | Plugin marketplace panel |

### 7.3 Deliverables (Phase 6 Complete When)

- [ ] All service agents respond to queries
- [ ] OAuth flows work for Google/GitHub/Spotify
- [ ] Plugins load dynamically from `plugins/`
- [ ] Frontend can install/enable/disable plugins

---

## 8. PHASE 7: DESKTOP POLISH (Week 7-8)

### 8.1 Electron Hardening

| Item | Target |
|------|--------|
| `contextIsolation: true` | ✅ |
| `sandbox: true` | ✅ (where possible) |
| CSP headers | `script-src 'self'; object-src 'none'` |
| Preload | Only expose `ciciDesktop` API (no Node APIs) |
| Frameless window | Custom titlebar (drag, minimize, maximize, close) |

### 8.2 Window State Persistence

- Store bounds in `app.getPath('userData')/window-state.json`
- Restore on launch

### 8.3 System Tray (Complete)

- Custom .ico (multiple sizes)
- Menu: Open, Pause/Resume Listening, Restart Backend, Logs, Settings, Exit
- Double-click → show window
- Right-click → context menu

### 8.4 Auto-Start

- `app.setLoginItemSettings({ openAtLogin: true, path: process.execPath })`
- Settings toggle in UI

### 8.5 Native Notifications

- `electron.Notification` for alerts (battery, weather, calendar)
- Click notification → focus window + relevant tab

### 8.6 Auto-Updater

- `electron-updater` with GitHub Releases provider
- Silent download, prompt install on restart
- Check on startup + periodic (4h)

### 8.7 Deliverables (Phase 7 Complete When)

- [ ] Frameless window with custom titlebar
- [ ] Window position/size restored
- [ ] System tray fully functional
- [ ] Auto-start toggle works
- [ ] Native notifications work
- [ ] Auto-updater checks GitHub releases

---

## 9. PHASE 8: BUILD & DISTRIBUTION (Week 8-9)

### 9.1 Python Bundling

| Item | Spec |
|------|------|
| PyInstaller spec | `backend/cici-backend.spec` |
| Include | `cici_os/`, `backend/*.py`, `requirements.txt`, models |
| Exclude | `__pycache__`, `.pytest_cache`, tests |
| Output | `backend-dist/cici-backend.exe` |

### 9.2 Electron Build

| Step | Command |
|------|---------|
| 1 | Vite build → `dist/` |
| 2 | esbuild → `dist-electron/main.cjs`, `preload.cjs` |
| 3 | electron-builder config: `asarUnpack: ['backend/**/*']`, `extraResources: [{ from: 'backend-dist', to: 'backend' }]` |
| 4 | NSIS: desktop shortcut, start menu, uninstaller |
| 5 | Portable: `target: ['nsis', 'portable']` |

### 9.3 Code Signing (Production)

- Windows EV certificate (or standard + SmartScreen reputation)
- `electron-builder` sign config
- Timestamp server

### 9.4 Build Scripts

| Script | Purpose |
|--------|---------|
| `scripts/build-windows.bat` | Full pipeline |
| `scripts/package-python.bat` | PyInstaller only |
| `.github/workflows/build.yml` | CI/CD |

### 9.5 Deliverables (Phase 8 Complete When)

- [ ] `scripts/build-windows.bat` produces `release/CICI Setup.exe` and `release/CICI.exe`
- [ ] Installer runs on clean Windows VM → app launches → all features work
- [ ] Portable exe runs without install
- [ ] Code signing configured (production)

---

## 10. PHASE 9: TESTING & OPTIMIZATION (Week 9-10)

### 10.1 Performance Targets

| Metric | Target | Validation |
|--------|--------|------------|
| Cold start | < 5s | Splash screen → interactive |
| Voice response | < 2s | Wake word → first TTS chunk |
| Automation latency | < 500ms | Command → app launch |
| Memory search | < 100ms | SQLite + ChromaDB query |
| WS latency | < 50ms | Localhost ping-pong |
| Idle CPU | < 5% | VAD-based wake, no continuous processing |
| RAM | < 500MB | Model quantization, lazy loading |

### 10.2 Testing Checklist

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

## 11. BACKWARD COMPATIBILITY STRATEGY

### 11.1 WebSocket Protocol Versioning

```python
# Backend accepts both old and new message formats
# Old: {"type": "speech_input", "text": "..."}
# New: {"type": "voice_input", "payload": {"text": "..."}, "requestId": "..."}

# Response translation layer in WS handler
```

### 11.2 Settings Migration

- On first launch: read `localStorage` keys → write to keychain/SQLite → delete from localStorage
- Migration flag in SQLite `meta` table

### 11.3 Memory Migration

- Read `backend/memory_db.json` → import to SQLite
- Read `localStorage.cici_memories` → import to ChromaDB
- Read `localStorage.cici_chat_history` → import to SQLite `conversations`

### 11.4 Frontend Feature Parity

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

## 12. RISK MITIGATION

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

## 13. SUCCESS CRITERIA (Definition of Done)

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
- [ ] **Performance** - all targets in Section 10.1 met
- [ ] **Crash recovery** - Python crash → auto-restart → WS reconnect

---

## 14. IMMEDIATE NEXT ACTIONS

1. **Create missing backend core files** (config.py, logging_config.py, security.py, websocket_handler.py)
2. **Complete Voice Agent + 4 voice engines**
3. **Complete Memory Agent + SQLite/ChromaDB stores**
4. **Fix Electron Python spawn + health checks**
5. **Create Zustand store + useWebSocket hook**
6. **Extract 8 frontend components from legacy App.tsx**
7. **Implement API key migration to keyring**
8. **Delete legacy `backend/` folder and `server.ts`**
9. **Add PyInstaller step to build**
10. **Run full build → test installer on clean VM**

---

## 15. VALIDATION CHECKLIST PER PHASE

### Phase 1 Complete When:
- [ ] `python -m backend.cici_os.main` starts FastAPI on :8000
- [ ] `ws://localhost:8000/ws` accepts connections
- [ ] EventBus publishes/subscribes events
- [ ] AgentManager routes `user.command` → `IntentAgent` → `DesktopAgent` → opens calculator
- [ ] Electron `npm run dev:desktop` spawns Python, shows window, tray works
- [ ] Health check: Electron polls `/api/status` before WS connect

### Phase 2 Complete When:
- [ ] Frontend builds independently (`cd frontend && npm run build`)
- [ ] `useCiciStore` manages all state
- [ ] `useWebSocket` connects to Python backend
- [ ] All 8 components render without errors
- [ ] Settings panel saves to backend (not localStorage)
- [ ] API keys migrated to keychain, removed from localStorage

### Phase 3 Complete When:
- [ ] "Hey CICI" detected by Porcupine → `voice_agent` emits `wake_word_detected`
- [ ] VAD triggers on speech → STT streams tokens → WS `speech_chunk`
- [ ] LLM response → TTS streams audio chunks → Frontend plays via AudioWorklet
- [ ] Interruption works (speak during TTS → cancels TTS, processes new input)

### Phase 8 Complete When:
- [ ] `scripts/build-windows.bat` produces `release/CICI Setup.exe` and `release/CICI.exe`
- [ ] Installer runs on clean Windows VM → app launches → all features work

---

**Document Version:** 1.0  
**Author:** Principal Software Architect  
**Status:** Ready for Implementation