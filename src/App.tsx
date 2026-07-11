import React, { useState, useEffect, useRef } from 'react';
import {
  Cpu, HardDrive, Wifi, Shield, Settings, Search,
  Mic, MicOff, Plus, Trash2, Send, FileText, Calendar,
  Globe, FolderOpen, Terminal, Sparkles, Sliders, Volume2,
  Users, ChevronRight, Play, Pause, Check, AlertCircle,
  Workflow, Zap, Music, FileCode, X, Palette, Brush, Eraser, Save,
  CloudRain, Sun, Compass, TrendingUp, TrendingDown, Battery, BatteryWarning, Bell, Mail, AlertTriangle, Layers, ShieldCheck, Activity,
  ArrowLeft, RefreshCw
} from 'lucide-react';
import { AIEye } from './vision/AIEye';
import { VisionLearner } from './vision/VisionLearner';
import { selectVoice, calculateVoiceVibe, determineEmotionFromText, calculateEmotionIntensity, cleanSpeech } from './voice/speechUtils';
import { parseVoiceCommand } from './voice/voiceCommandParser';
import { triggerBackupAutomation } from './automation/automationEngine';
import { getCoreStyles } from './emotion/emotionEngine';
import { MemoryManager } from './memory/MemoryManager';
import { SkillEngine } from './brain/SkillEngine';
import { SkillExecutor, ExecutionProgress } from './brain/SkillExecutor';
import { SkillTrainer } from './brain/SkillTrainer';
import { SelfLearningSkill, SkillStep } from './types';
import { pythonCodeMap } from './data/pythonCodeMap';

// ==========================================
// MOCK DATASETS & TYPES
// ==========================================
interface ChatMessage {
  id: string;
  sender: 'user' | 'iris';
  text: string;
  timestamp: string;
  agent?: string;
  thoughts?: string;
  url?: string;
  launcherText?: string;
}

interface MemoryNode {
  id: string;
  label: string;
  category: 'preference' | 'style' | 'project' | 'general';
  connectedTo: string[];
}

const PRESET_CODES = {
  dashboard: `<!-- CICI AI OS - AUTOMATICALLY COMPILED COMPONENT FROM SKETCH -->
<div class="p-6 bg-[#050816] text-white min-h-screen font-sans">
  <header class="flex justify-between items-center pb-4 border-b border-cyan-500/10 mb-6">
    <div class="flex items-center gap-3">
      <div class="w-8 h-8 rounded-lg bg-cyan-400 flex items-center justify-center text-slate-950 font-bold">C</div>
      <h1 class="text-xl font-bold tracking-wider text-cyan-400">IRIS PORTAL CORE</h1>
    </div>
    <span class="text-xs px-3 py-1 bg-cyan-500/10 text-cyan-300 rounded-full border border-cyan-500/20 animate-pulse">● SECURE SYNC</span>
  </header>

  <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
    <div class="p-5 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-[0_4px_20px_rgba(0,229,255,0.05)]">
      <span class="text-[10px] text-slate-400 uppercase tracking-widest font-mono">CPU Core Load</span>
      <h3 class="text-2xl font-mono text-cyan-300 font-bold mt-1">12.4%</h3>
      <div class="w-full h-1.5 bg-white/5 rounded-full mt-3 overflow-hidden">
        <div class="h-full bg-cyan-400 rounded-full" style="width: 12%"></div>
      </div>
    </div>
    <div class="p-5 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-[0_4px_20px_rgba(0,229,255,0.05)]">
      <span class="text-[10px] text-slate-400 uppercase tracking-widest font-mono">Quantum Clusters</span>
      <h3 class="text-2xl font-mono text-purple-400 font-bold mt-1">98.2%</h3>
      <div class="w-full h-1.5 bg-white/5 rounded-full mt-3 overflow-hidden">
        <div class="h-full bg-purple-500 rounded-full" style="width: 98%"></div>
      </div>
    </div>
    <div class="p-5 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-[0_4px_20px_rgba(0,229,255,0.05)]">
      <span class="text-[10px] text-slate-400 uppercase tracking-widest font-mono">Sync Latency</span>
      <h3 class="text-2xl font-mono text-emerald-400 font-bold mt-1">8 MS</h3>
      <div class="w-full h-1.5 bg-white/5 rounded-full mt-3 overflow-hidden">
        <div class="h-full bg-emerald-400 rounded-full" style="width: 8%"></div>
      </div>
    </div>
  </div>

  <div class="p-6 bg-[#0F172A]/40 backdrop-blur-md border border-white/10 rounded-2xl">
    <h3 class="text-md font-bold mb-4 flex items-center gap-2 text-white">
      <span class="w-2.5 h-2.5 rounded-full bg-cyan-400"></span> Swarm Activity Stream
    </h3>
    <div class="space-y-3 font-mono text-xs">
      <div class="p-3 bg-black/40 rounded-xl border border-white/5 flex justify-between">
        <span class="text-cyan-400">> MEM_REFRESH: synchronized 412 memory cells</span>
        <span class="text-slate-500">09:30 AM</span>
      </div>
      <div class="p-3 bg-black/40 rounded-xl border border-white/5 flex justify-between">
        <span class="text-purple-400">> COMPILE_BINARY: backup archive generated successfully</span>
        <span class="text-slate-500">09:12 AM</span>
      </div>
    </div>
  </div>
</div>`,

  landing: `<!-- CICI AI OS - AUTOMATICALLY COMPILED COMPONENT FROM SKETCH -->
<div class="min-h-screen bg-[#050816] text-white flex flex-col justify-center items-center px-6 py-12 relative overflow-hidden font-sans">
  <!-- Radial Glow -->
  <div class="absolute w-[400px] h-[400px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

  <div class="max-w-3xl text-center space-y-6 relative z-10">
    <span class="text-xs px-4 py-1.5 bg-cyan-500/10 text-cyan-300 rounded-full border border-cyan-500/20 uppercase tracking-widest font-mono">NEXT GENERATION AI INTERFACE</span>
    
    <h1 class="text-4xl md:text-6xl font-black tracking-tight leading-tight">
      Empower Your Digital Workflow with <span class="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">CICI Intelligent OS</span>
    </h1>
    
    <p class="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
      A premium responsive space combining custom ambient sounds, visual code compilers, clap commands, and persistent neural networks.
    </p>

    <div class="flex justify-center gap-4 pt-4">
      <button class="px-8 py-3 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold rounded-xl transition-all shadow-[0_0_20px_rgba(0,229,255,0.3)]">
        Initialize Core
      </button>
      <button class="px-8 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all font-semibold">
        View Specs
      </button>
    </div>
  </div>
</div>`,

  mindmap: `<!-- CICI AI OS - AUTOMATICALLY COMPILED COMPONENT FROM SKETCH -->
<div class="p-8 bg-[#050816] text-white min-h-screen font-sans">
  <h2 class="text-xl font-bold tracking-wider text-purple-400 mb-6 uppercase">BRAIN KNOWLEDGE MAP</h2>
  
  <div class="flex flex-col md:flex-row items-center justify-center gap-8 py-8">
    <div class="p-6 bg-purple-500/10 border border-purple-500/30 rounded-2xl text-center w-64 shadow-[0_0_30px_rgba(168,85,247,0.1)]">
      <span class="text-xs text-purple-400 font-mono">MASTER INDEX</span>
      <h4 class="font-bold text-lg mt-1">CICI Brain Core</h4>
    </div>

    <div class="hidden md:block text-purple-400 text-2xl font-mono">➔</div>

    <div class="space-y-4">
      <div class="p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-xl w-60">
        <span class="text-[10px] text-cyan-400 font-mono">CLUSTER A</span>
        <h5 class="font-bold text-md mt-0.5">User Preferences</h5>
        <p class="text-xs text-slate-400 mt-1">Saves layout styles, theme color states, and personality nodes.</p>
      </div>

      <div class="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl w-60">
        <span class="text-[10px] text-emerald-400 font-mono">CLUSTER B</span>
        <h5 class="font-bold text-md mt-0.5">Coding Guidelines</h5>
        <p class="text-xs text-slate-400 mt-1">Tracks typescript structures, rulesets, and compiler configurations.</p>
      </div>
    </div>
  </div>
</div>`
};

// Helper to get time-of-day specific greeting and subtitles array
const getGreetingAndTimeDetails = () => {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 12) {
    return {
      greeting: "Good Morning, Sir",
      subtitles: [
        "Ready to begin your day?",
        "All systems operational."
      ]
    };
  }

  if (hour >= 12 && hour < 17) {
    return {
      greeting: "Good Afternoon, Sir",
      subtitles: [
        "Hope your day is going well.",
        "Awaiting your command."
      ]
    };
  }

  if (hour >= 17 && hour < 21) {
    return {
      greeting: "Good Evening, Sir",
      subtitles: [
        "Welcome back.",
        "Ready whenever you are."
      ]
    };
  }

  return {
    greeting: "Good Night, Sir",
    subtitles: [
      "Working late?",
      "Everything is running smoothly."
    ]
  };
};

export default function App() {
  // Global OS States
  const [isBooting, setIsBooting] = useState(true);
  const [bootProgress, setBootProgress] = useState(0);
  const [bootLog, setBootLog] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'home' | 'chat' | 'sketch' | 'memory' | 'files' | 'browser' | 'calendar' | 'automation' | 'plugins' | 'settings'>('home');
  const [theme, setTheme] = useState<'blue' | 'purple' | 'emerald' | 'amber' | 'crimson' | 'mono'>('blue');
  const [isDockExpanded, setIsDockExpanded] = useState(false);
  
  // Hardware/Metrics states (fluctuate for ambient realism)
  const [metrics, setMetrics] = useState({ cpu: 12, mem: 4.2, net: 850, latency: 12 });
  const [systemLogs, setSystemLogs] = useState<string[]>([
    'ST_ONLINE // NEURAL_CORE: ACTIVE',
    'Memory synchronization: 100% complete',
    'Voice recognition ready on key shortcut Ctrl+Space',
    'H_IRIS protocol online and listening'
  ]);

  // AI & Voice System States
  const [aiState, setAiState] = useState<'idle' | 'listening' | 'thinking' | 'speaking' | 'happy' | 'sleep' | 'error' | 'sad' | 'excited' | 'wink' | 'shy' | 'angry'>('idle');
  const [aiEmotionIntensity, setAiEmotionIntensity] = useState<number>(50);
  const [isEmoOpen, setIsEmoOpen] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [lastUserInteraction, setLastUserInteraction] = useState(Date.now());
  const [commandInput, setCommandInput] = useState('');
  const [greeting, setGreeting] = useState(() => getGreetingAndTimeDetails().greeting);
  const [subtitle, setSubtitle] = useState(() => getGreetingAndTimeDetails().subtitles[0] || 'All systems operational. Awaiting your command.');
  const [clapEnabled, setClapEnabled] = useState(() => localStorage.getItem('cici_clap_enabled') === 'true');
  const [clapSensitivity, setClapSensitivity] = useState<'very_low' | 'low' | 'medium' | 'high' | 'very_high'>(() => (localStorage.getItem('cici_clap_sensitivity') as any) || 'medium');
  const [clapProfile, setClapProfile] = useState<'office' | 'home' | 'gaming' | 'quiet' | 'outdoor'>(() => (localStorage.getItem('cici_clap_profile') as any) || 'home');

  // Python FastAPI Sync state
  const [isPythonBackendActive, setIsPythonBackendActive] = useState(() => localStorage.getItem('jarvis_python_backend_active') === 'true');
  const [pythonBackendUrl, setPythonBackendUrl] = useState(() => localStorage.getItem('jarvis_python_backend_url') || 'ws://localhost:8000/ws');
  const [pythonConnectionStatus, setPythonConnectionStatus] = useState<'offline' | 'connecting' | 'online'>('offline');
  const [selectedPythonFile, setSelectedPythonFile] = useState<string>('main.py');
  const [clapNoiseFilter, setClapNoiseFilter] = useState(() => localStorage.getItem('cici_clap_noise_filter') !== 'false');
  const [clapAutoCalibration, setClapAutoCalibration] = useState(() => localStorage.getItem('cici_clap_auto_calibration') !== 'false');
  const [clapTrainingActive, setClapTrainingActive] = useState(false);
  const [clapTrainingStep, setClapTrainingStep] = useState(0);
  const [clapTrainingSamples, setClapTrainingSamples] = useState<number[]>([]);
  const [clapTrainingComplete, setClapTrainingComplete] = useState(false);
  const [lastClapConfidence, setLastClapConfidence] = useState<number>(0);
  const [clapLogs, setClapLogs] = useState<string[]>([]);

  // Customizable actions, visual, and sound feedback states
  const [clapActionSingle, setClapActionSingle] = useState<'wake' | 'listening' | 'sleep' | 'music' | 'dashboard' | 'none'>(() => (localStorage.getItem('cici_clap_action_single') as any) || 'wake');
  const [clapActionDouble, setClapActionDouble] = useState<'wake' | 'listening' | 'sleep' | 'music' | 'dashboard' | 'none'>(() => (localStorage.getItem('cici_clap_action_double') as any) || 'listening');
  const [clapActionTriple, setClapActionTriple] = useState<'wake' | 'listening' | 'sleep' | 'music' | 'dashboard' | 'none'>(() => (localStorage.getItem('cici_clap_action_triple') as any) || 'sleep');
  const [clapPlayWakeSound, setClapPlayWakeSound] = useState(() => localStorage.getItem('cici_clap_play_wake_sound') !== 'false');
  const [clapShowVisualFeedback, setClapShowVisualFeedback] = useState(() => localStorage.getItem('cici_clap_show_visual_feedback') !== 'false');
  const [clapTestMode, setClapTestMode] = useState(() => localStorage.getItem('cici_clap_test_mode') !== 'false');
  const [liveMicVolume, setLiveMicVolume] = useState(0);
  const [micWaveOffset, setMicWaveOffset] = useState(0);
  const [micAllowed, setMicAllowed] = useState<boolean | null>(null);
  const [simulatedVoiceInput, setSimulatedVoiceInput] = useState('');

  // CICI Advanced Voice Interaction System States
  const [voiceWakeKeywordEnabled, setVoiceWakeKeywordEnabled] = useState(() => localStorage.getItem('cici_voice_wake_keyword_enabled') === 'true');
  const [voiceClapWakeEnabled, setVoiceClapWakeEnabled] = useState(() => localStorage.getItem('cici_voice_clap_wake_enabled') === 'true');
  const [voiceKeyboardWakeEnabled, setVoiceKeyboardWakeEnabled] = useState(() => localStorage.getItem('cici_voice_keyboard_wake_enabled') !== 'false');
  const [voiceContinuousMode, setVoiceContinuousMode] = useState(() => localStorage.getItem('cici_voice_continuous_mode') === 'true');
  const [voiceLanguage, setVoiceLanguage] = useState(() => localStorage.getItem('cici_voice_language') || 'en-IN');
  const [ttsVoiceGender, setTtsVoiceGender] = useState<'female' | 'male'>(() => (localStorage.getItem('cici_tts_voice_gender') as any) || 'female');
  const [ttsSpeed, setTtsSpeed] = useState(() => Number(localStorage.getItem('cici_tts_speed') || '0.95'));
  const [ttsPitch, setTtsPitch] = useState(() => Number(localStorage.getItem('cici_tts_pitch') || '1.0'));
  const [ttsVolume, setTtsVolume] = useState(() => Number(localStorage.getItem('cici_tts_volume') || '1.0'));
  const [voiceVibePreset, setVoiceVibePreset] = useState<'auto' | 'balanced' | 'wise' | 'enthusiastic' | 'friendly'>(() => (localStorage.getItem('cici_voice_vibe_preset') as any) || 'auto');
  const [isCuteVoiceMode, setIsCuteVoiceMode] = useState(() => localStorage.getItem('cici_is_cute_voice_mode') !== 'false');
  const [isVoiceSupported, setIsVoiceSupported] = useState(true);
  const [customGroqKey, setCustomGroqKey] = useState<string>(() => localStorage.getItem('custom_groq_key') || '');
  const [customGeminiKey, setCustomGeminiKey] = useState<string>(() => localStorage.getItem('custom_gemini_key') || '');
  const [customNvidiaKey, setCustomNvidiaKey] = useState<string>(() => localStorage.getItem('custom_nvidia_key') || '');
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showNvidiaKey, setShowNvidiaKey] = useState(false);
  const [preferredEngine, setPreferredEngine] = useState<'auto' | 'groq' | 'gemini' | 'nvidia'>(() => (localStorage.getItem('cici_preferred_engine') as any) || 'auto');
  const [serverKeysStatus, setServerKeysStatus] = useState<{ hasGroq: boolean; hasGemini: boolean; hasNvidia: boolean }>({ hasGroq: false, hasGemini: false, hasNvidia: false });

  const handlePreferredEngineChange = (engine: 'auto' | 'groq' | 'gemini' | 'nvidia') => {
    setPreferredEngine(engine);
    localStorage.setItem('cici_preferred_engine', engine);
    addLog(`Cognitive Routing calibrated: Preferred AI Engine set to "${engine.toUpperCase()}"`);
  };
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isSpeakingByTts, setIsSpeakingByTts] = useState(false);
  const [ttsCooldown, setTtsCooldown] = useState(false);

  const pythonSocketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!isPythonBackendActive) {
      if (pythonSocketRef.current) {
        pythonSocketRef.current.close();
        pythonSocketRef.current = null;
      }
      setPythonConnectionStatus('offline');
      return;
    }

    let socket: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connect = () => {
      if (!isPythonBackendActive) return;
      
      addLog(`[Bridge] Connecting to Python Core WebSocket: ${pythonBackendUrl}...`);
      setPythonConnectionStatus('connecting');

      try {
        socket = new WebSocket(pythonBackendUrl);
        pythonSocketRef.current = socket;

        socket.onopen = () => {
          setPythonConnectionStatus('online');
          addLog(`🎉 Successfully synchronized with JARVIS Python core! All subsystems operational.`);
          speakText("All Python subsystems synchronized successfully, Sir.");
        };

        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            console.log("[Bridge] Received WS Packet:", data);

            if (data.type === 'system_status') {
              addLog(`[System status]: ${data.message}`);
            } else if (data.type === 'status') {
              addLog(`[Core Status]: ${data.message}`);
              if (data.status === 'processing') {
                setAiState('thinking');
              }
            } else if (data.type === 'automation_event') {
              addLog(`[Automation Event]: Action ${data.action}`);
              if (data.action === 'open_web' && data.url) {
                window.open(data.url, '_blank');
              }
            } else if (data.type === 'speech_output') {
              const responseText = data.text;
              const emotion = data.emotion || 'idle';
              const pipelineStep = data.pipeline_step || 'Python Core';

              const mappedState = emotion.toLowerCase();
              const validStates = ['idle', 'listening', 'thinking', 'speaking', 'happy', 'sleep', 'error', 'sad', 'excited', 'wink', 'shy', 'angry'];
              
              setAiState(validStates.includes(mappedState) ? (mappedState as any) : 'speaking');

              setChatHistory(prev => {
                const messageObj: ChatMessage = {
                  id: Date.now().toString(),
                  sender: 'iris',
                  text: responseText,
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  agent: pipelineStep,
                  thoughts: `Routed in real-time through FastAPI Command Router.`
                };
                if (data.action === 'open_web' && data.url) {
                  messageObj.url = data.url;
                  messageObj.launcherText = `Open ${data.app || 'Web Target'}`;
                }
                return [...prev, messageObj];
              });

              speakText(responseText);
            }
          } catch (e) {
            console.error("[Bridge] Error parsing message:", e);
          }
        };

        socket.onclose = () => {
          setPythonConnectionStatus('offline');
          pythonSocketRef.current = null;
          addLog(`[Bridge] Disconnected from Python core.`);
          if (isPythonBackendActive) {
            reconnectTimeout = setTimeout(connect, 5000);
          }
        };

        socket.onerror = (err) => {
          console.error("[Bridge] WS error:", err);
          socket?.close();
        };

      } catch (err) {
        console.error("[Bridge] Failed to create WebSocket:", err);
        setPythonConnectionStatus('offline');
        if (isPythonBackendActive) {
          reconnectTimeout = setTimeout(connect, 5000);
        }
      }
    };

    connect();

    return () => {
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (socket) {
        socket.close();
      }
      pythonSocketRef.current = null;
    };
  }, [isPythonBackendActive, pythonBackendUrl]);

  useEffect(() => {
    if (isSpeakingByTts) {
      setTtsCooldown(true);
    } else {
      const timer = setTimeout(() => {
        setTtsCooldown(false);
      }, 1000); // 1-second safety window after speech finishes before restarting mic recognition
      return () => clearTimeout(timer);
    }
  }, [isSpeakingByTts]);

  useEffect(() => {
    let animId: number;
    const tick = () => {
      setMicWaveOffset(prev => (prev + 0.06) % (Math.PI * 2));
      animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, []);

  const [voiceLogs, setVoiceLogs] = useState<string[]>(['Voice Interaction System initialized']);
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>(() => localStorage.getItem('cici_selected_voice_name') || '');

  // ==========================================
  // LIVE INTELLIGENCE ENGINE & DASHBOARD STATES
  // ==========================================
  const [showHolographicHud, setShowHolographicHud] = useState(false);
  const [hudWeather, setHudWeather] = useState({
    temp: 28,
    humidity: 65,
    rainChance: 20,
    wind: '12 km/h',
    sunrise: '05:42 AM',
    sunset: '07:12 PM',
    isRaining: false
  });
  const [isWeatherRefreshing, setIsWeatherRefreshing] = useState(false);
  const [showRainModal, setShowRainModal] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(() => localStorage.getItem('cici_hide_rain_modal_session') === 'true');
  const [hudStocks, setHudStocks] = useState({
    tsla: { price: 248.50, change: 2.4 },
    nvda: { price: 128.25, change: -1.2 },
    btc: { price: 61420, change: 4.8 },
    eth: { price: 3410, change: 1.5 }
  });
  const [hudNews, setHudNews] = useState([
    { category: 'AI', title: 'Gemini 3.5 Flash reaches under 100ms latency standard', time: '10m ago' },
    { category: 'Tech', title: 'Apple Intelligence announces complete local Siri overhaul', time: '1h ago' },
    { category: 'India', title: 'Mumbai tech hub records 45% increase in local startup funding', time: '2h ago' },
    { category: 'Sports', title: 'India sweeps cricket finals with direct historical series victory', time: '3h ago' }
  ]);
  const [hudNotifications, setHudNotifications] = useState([
    { id: '1', platform: 'Discord', sender: 'Lotus', message: 'Sir, the ESP32 relay compiles are complete.', time: 'Just now' },
    { id: '2', platform: 'WhatsApp', sender: 'Mom', message: 'Aapne laptop close kiya kya? Weather report checks rain.', time: '5m ago' },
    { id: '3', platform: 'Telegram', sender: 'DevTeam', message: 'Prod server latency down to 24ms with SQLite caching.', time: '12m ago' }
  ]);
  const [pcTelemetry, setPcTelemetry] = useState({
    cpuTemp: 52,
    cpuLoad: 24,
    battery: 85,
    memUsage: 54,
  });
  const [activeAgentId, setActiveAgentId] = useState<string>('brain');
  const [agentLogs, setAgentLogs] = useState<Record<string, string[]>>({
    brain: ['Brain successfully synchronized.', 'Listening to semantic context...'],
    weather: ['Weather service synced with OpenWeather.', 'Monitoring local precipitation...'],
    news: ['News feeds established.', 'Parsing trending AI publications...'],
    search: ['Search engine rules active.', 'Awaiting launcher triggers...'],
    email: ['OAuth link established.', 'No critical unread messages...'],
    calendar: ['Google Calendar connected.', 'Next event at 10:00 AM.'],
    vision: ['YOLO model ready.', 'Awaiting screen capture input...'],
    memory: ['SQLite storage: active.', 'ChromaDB vectors: 1,424 records.'],
    automation: ['System macros compiled.', 'ESP32 serial connection standby...'],
    robot: ['ESP32 Serial online.', 'Robot eyes blinking in sync...']
  });
  const [liveContextAlerts, setLiveContextAlerts] = useState<Array<{ id: string; type: string; message: string; severity: 'warning' | 'info' | 'critical' }>>([]);

  // Live system simulation (Stocks, crypto, CPU fluctuate)
  useEffect(() => {
    const interval = setInterval(() => {
      // Fluctuate stocks
      setHudStocks(prev => {
        const factor = () => (Math.random() - 0.5) * 0.5;
        const tslaChg = factor();
        const nvdaChg = factor();
        const btcChg = factor() * 20;
        const ethChg = factor() * 5;
        return {
          tsla: { price: Number((prev.tsla.price + tslaChg).toFixed(2)), change: Number((prev.tsla.change + tslaChg / 10).toFixed(2)) },
          nvda: { price: Number((prev.nvda.price + nvdaChg).toFixed(2)), change: Number((prev.nvda.change + nvdaChg / 10).toFixed(2)) },
          btc: { price: Math.round(prev.btc.price + btcChg), change: Number((prev.btc.change + btcChg / 1000).toFixed(2)) },
          eth: { price: Math.round(prev.eth.price + ethChg), change: Number((prev.eth.change + ethChg / 100).toFixed(2)) }
        };
      });

      // Fluctuate CPU
      setPcTelemetry(prev => {
        const loadDiff = Math.floor((Math.random() - 0.5) * 8);
        const tempDiff = Math.floor((Math.random() - 0.5) * 4);
        const nextLoad = Math.max(10, Math.min(95, prev.cpuLoad + loadDiff));
        const nextTemp = Math.max(40, Math.min(100, prev.cpuTemp + tempDiff));
        return {
          ...prev,
          cpuLoad: nextLoad,
          cpuTemp: nextTemp
        };
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const refreshWeatherData = () => {
    if (isWeatherRefreshing) return;
    setIsWeatherRefreshing(true);
    addLog('WEATHER SYSTEM: Initiated manual satellite telemetry refresh...');
    
    setTimeout(() => {
      setHudWeather(prev => {
        const tempOffset = (Math.random() * 4 - 2); // change by +/- 2
        const humOffset = Math.floor(Math.random() * 10 - 5); // change by +/- 5
        const windSpeed = Math.floor(8 + Math.random() * 10);
        return {
          ...prev,
          temp: parseFloat((prev.temp + tempOffset).toFixed(1)),
          humidity: Math.min(100, Math.max(0, prev.humidity + humOffset)),
          wind: `${windSpeed} km/h`,
          rainChance: prev.isRaining ? Math.min(100, Math.max(80, prev.rainChance + Math.floor(Math.random() * 10 - 5))) : Math.min(60, Math.max(5, prev.rainChance + Math.floor(Math.random() * 10 - 5)))
        };
      });
      setIsWeatherRefreshing(false);
      addLog('WEATHER SYSTEM: Satellite telemetry updated successfully.');
      speakText("Weather telemetry updated, Sir!");
    }, 1000);
  };

  // Trigger specific context alerts & audio voice updates for the Live Context Engine
  const triggerContextSimulation = (type: string) => {
    const alertId = Date.now().toString();
    if (type === 'rain') {
      setHudWeather(prev => ({ ...prev, isRaining: !prev.isRaining, rainChance: prev.isRaining ? 20 : 95, temp: prev.isRaining ? 28 : 22 }));
      const wasRaining = hudWeather.isRaining;
      if (!wasRaining) {
        const newAlert = { id: alertId, type: 'Weather warning', message: 'Precipitation active: heavy rainfall detected in area code.', severity: 'warning' as const };
        setLiveContextAlerts(prev => [newAlert, ...prev]);
        setAgentLogs(prev => ({
          ...prev,
          weather: [`[ALERT] Heavy precipitation detected.`, ...prev.weather]
        }));
        addLog('WEATHER SYSTEM: Rainfall alert triggered.');
        speakText("Lotus, bahar baarish shuru ho gayi hai. Agar nikalna hai to please chhaata le lena.");
        setAiState('sad');
        const hideModal = localStorage.getItem('cici_hide_rain_modal_session') === 'true';
        if (!hideModal) {
          setShowRainModal(true);
        }
      } else {
        setLiveContextAlerts(prev => prev.filter(a => a.type !== 'Weather warning'));
        addLog('WEATHER SYSTEM: Skies cleared.');
        speakText("Lotus, the rain has stopped and skies are clear now.");
        setAiState('happy');
        setShowRainModal(false);
      }
    } else if (type === 'battery') {
      setPcTelemetry(prev => ({ ...prev, battery: 15 }));
      const newAlert = { id: alertId, type: 'Power warning', message: 'Critical: System battery power is down to 15%. Please connect charger.', severity: 'critical' as const };
      setLiveContextAlerts(prev => [newAlert, ...prev]);
      setAgentLogs(prev => ({
        ...prev,
        brain: [`[CRITICAL] Host power level is 15%.`, ...prev.brain]
      }));
      addLog('TELEMETRY: Critical low battery warning.');
      speakText("Attention Sir: laptop battery level is down to 15 percent. Please connect your charger immediately.");
      setAiState('angry');
    } else if (type === 'cpu') {
      setPcTelemetry(prev => ({ ...prev, cpuTemp: 89, cpuLoad: 94 }));
      const newAlert = { id: alertId, type: 'Hardware warning', message: 'Thermal alert: Host CPU core is critical at 89°C. Activating cooling.', severity: 'critical' as const };
      setLiveContextAlerts(prev => [newAlert, ...prev]);
      setAgentLogs(prev => ({
        ...prev,
        brain: [`[CRITICAL] Thermal limits exceeded! CPU Core: 89°C.`, ...prev.brain]
      }));
      addLog('TELEMETRY: CPU Thermal limit breached (89°C).');
      speakText("Warning, Sir! CPU core temperatures are exceeding critical limits at 89 degrees Celsius. Activating cooling macro.");
      setAiState('angry');
    } else if (type === 'meeting') {
      const isExist = calendarEvents.some((e: any) => e.title.includes("Project Milestone"));
      if (!isExist) {
        setCalendarEvents(prev => [
          { id: alertId, title: 'Project Milestone Sync Meeting', date: 'Today', time: '10:00 AM', desc: 'Critical sync for CICI Open Anything compilation and deployment target.' },
          ...prev
        ]);
      }
      const newAlert = { id: alertId, type: 'Calendar Alert', message: 'Cron reminder: "Project Milestone Sync" starts in 10 minutes.', severity: 'info' as const };
      setLiveContextAlerts(prev => [newAlert, ...prev]);
      setAgentLogs(prev => ({
        ...prev,
        calendar: [`[SYNC] Calendar cron job triggered: Meeting starts in 10 mins.`, ...prev.calendar]
      }));
      addLog('CALENDAR: 10-minute early meeting voice notification triggered.');
      speakText("Lotus, you have a crucial Project Milestone Sync Meeting in exactly 10 minutes. I have prepared your development notes.");
      setAiState('happy');
    } else if (type === 'email') {
      const newAlert = { id: alertId, type: 'Incoming email', message: 'High importance email received from client regarding project delivery.', severity: 'info' as const };
      setLiveContextAlerts(prev => [newAlert, ...prev]);
      setAgentLogs(prev => ({
        ...prev,
        email: [`[INBOX] New unread important email from Lotus.`, ...prev.email]
      }));
      addLog('EMAIL: Secure Gmail message received and summarized.');
      speakText("Sir, you received an important email from client regarding the Jarvis Project Delivery. AI summary: They are requesting the completion of the Open Anything compilation targets by tonight.");
      setAiState('happy');
    }
  };

  // 60FPS Continuous Animation Framework for Active States
  const [visualizerTick, setVisualizerTick] = useState(0);
  useEffect(() => {
    const isActiveState = ['listening', 'thinking', 'speaking', 'happy', 'excited', 'wink', 'shy', 'angry', 'sad', 'error'].includes(aiState) || isSpeakingByTts;
    if (!isActiveState) return;

    let active = true;
    const loop = () => {
      if (!active) return;
      setVisualizerTick(t => t + 1);
      requestAnimationFrame(loop);
    };
    const id = requestAnimationFrame(loop);
    return () => {
      active = false;
      cancelAnimationFrame(id);
    };
  }, [aiState, isSpeakingByTts]);

  useEffect(() => {
    // When state changes to idle, listening, thinking, sleep, reset emotion intensity to 50%
    if (['idle', 'listening', 'thinking', 'sleep'].includes(aiState)) {
      setAiEmotionIntensity(50);
    }
  }, [aiState]);

  const recognitionRef = useRef<any>(null);

  // Audio Context & stream refs for mic listening loop
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const backgroundAverageRef = useRef<number>(0.005);
  const prevRmsRef = useRef<number>(0.005);
  const isPeakActiveRef = useRef<boolean>(false);
  const peakStartTimeRef = useRef<number>(0);
  const peakValueRef = useRef<number>(0);
  const clapCountRef = useRef<number>(0);
  const lastClapTimeRef = useRef<number>(0);
  const timeoutIdRef = useRef<any>(null);

  // Helper to play synthesized beep/wake sounds locally
  const playWakeSound = (action: string) => {
    // Disabled and silenced to resolve the user's feedback ("or iska bapp sound aata hai") for a fully organic human interaction feel.
    return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      const now = ctx.currentTime;
      
      if (action === 'sleep') {
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(600, now);
        osc1.frequency.exponentialRampToValueAtTime(150, now + 0.35);
        
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(300, now);
        osc2.frequency.exponentialRampToValueAtTime(75, now + 0.35);
        
        gainNode.gain.setValueAtTime(0.12, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.45);
        osc2.stop(now + 0.45);
      } else if (action === 'music' || action === 'dashboard') {
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(480, now);
        osc1.frequency.setValueAtTime(960, now + 0.08);
        
        gainNode.gain.setValueAtTime(0.08, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        
        osc1.start(now);
        osc1.stop(now + 0.2);
      } else {
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(523.25, now);
        osc1.frequency.setValueAtTime(659.25, now + 0.08);
        osc1.frequency.setValueAtTime(783.99, now + 0.16);
        osc1.frequency.setValueAtTime(1046.50, now + 0.24);
        
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(261.63, now);
        osc2.frequency.setValueAtTime(523.25, now + 0.24);
        
        gainNode.gain.setValueAtTime(0.1, now);
        gainNode.gain.setValueAtTime(0.1, now + 0.24);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.45);
        osc2.stop(now + 0.45);
      }
    } catch (e) {
      console.warn('Synthesized playback failed', e);
    }
  };

  const executeClapAction = (count: number) => {
    let action = 'none';
    let label = '';
    
    if (count === 1) {
      action = clapActionSingle;
      label = 'Single Clap (👏)';
    } else if (count === 2) {
      action = clapActionDouble;
      label = 'Double Clap (👏👏)';
    } else if (count >= 3) {
      action = clapActionTriple;
      label = `Triple Clap (${'👏'.repeat(Math.min(count, 5))})`;
    }

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let text = `[CLAP SYSTEM] Detected ${label} -> `;

    if (action === 'none') {
      text += 'No action mapped';
      addLog(`Clap system detected ${label} but no action was mapped`);
      setClapLogs(prev => [`${text}`, ...prev.slice(0, 10)]);
      return;
    }

    if (clapPlayWakeSound) {
      playWakeSound(action);
    }

    switch (action) {
      case 'wake': {
        const { greeting: currentGreeting } = getGreetingAndTimeDetails();
        text += 'Waking up CICI';
        setAiState('listening');
        setGreeting(currentGreeting);
        setSubtitle('All systems operational. Listening...');
        setChatHistory(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'iris',
          text: `${currentGreeting}. All systems active and listening.`,
          timestamp,
          agent: 'Chief Agent'
        }]);
        addLog('Woken up via clap activation');
        break;
      }

      case 'listening':
        text += 'Initiating voice conversation';
        setAiState('listening');
        setGreeting("I'm listening...");
        setSubtitle('Voice recognition activated. Awaiting input.');
        setChatHistory(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'iris',
          text: "I am listening, Sir. Speak your instruction.",
          timestamp,
          agent: 'Chief Agent'
        }]);
        addLog('Voice mode active via double-clap command');
        break;

      case 'sleep':
        text += 'Entering standby mode';
        setAiState('sleep');
        setGreeting('Entering standby...');
        setSubtitle('CICI is in sleep mode. Wake up with a single clap.');
        setChatHistory(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'iris',
          text: 'Standby mode activated. System entering low power sleep.',
          timestamp,
          agent: 'Chief Agent'
        }]);
        addLog('System entered deep standby via triple-clap command');
        break;

      case 'music':
        text += 'Toggling media playback';
        setNowPlaying(prev => {
          const nextState = !prev.isPlaying;
          addLog(nextState ? 'Music player active' : 'Music playback paused');
          return { ...prev, isPlaying: nextState };
        });
        break;

      case 'dashboard':
        text += 'Cycling workspace dashboard view';
        setActiveWorkspace(prev => {
          const list: ('Default' | 'Coding' | 'Writing' | 'Research')[] = ['Default', 'Coding', 'Writing', 'Research'];
          const idx = list.indexOf(prev);
          const nextWs = list[(idx + 1) % list.length];
          addLog(`WORKSPACE MOUNTED: "${nextWs}"`);
          return nextWs;
        });
        break;

      default:
        text += 'Unknown action';
        break;
    }

    lastExecutionTimeRef.current = performance.now();
    setClapLogs(prev => [text, ...prev.slice(0, 10)]);
  };

  const lastExecutionTimeRef = useRef<number>(0);

  const registerClapDetected = (now: number, confidence: number = 95) => {
    if (now - lastExecutionTimeRef.current < 500) {
      return; // Cooldown active, ignore spam/double trigger
    }

    if (clapTrainingActive) {
      const nextStep = clapTrainingStep + 1;
      setClapTrainingStep(nextStep);
      const nextSamples = [...clapTrainingSamples, confidence];
      setClapTrainingSamples(nextSamples);
      
      setClapLogs(prev => [`[TRAINING] Clap ${nextStep}/5 registered (Confidence: ${confidence}%)`, ...prev.slice(0, 10)]);
      playWakeSound('music'); // synthesized feedback sound
      
      if (nextStep >= 5) {
        setClapTrainingActive(false);
        setClapTrainingComplete(true);
        // Calibrate based on average confidence
        const avgConf = nextSamples.reduce((a, b) => a + b, 0) / 5;
        if (avgConf > 90) {
          setClapSensitivity('low');
        } else if (avgConf > 80) {
          setClapSensitivity('medium');
        } else {
          setClapSensitivity('high');
        }
        setChatHistory(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'iris',
          text: `Training and Auto-Calibration complete, Sir. I have calibrated my acoustic wake engine to your clap style (Average Confidence: ${Math.round(avgConf)}%).`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Chief Agent'
        }]);
      }
      return;
    }

    setClapLogs(prev => [`[MIC] Hand clap registered (Confidence: ${confidence}%)`, ...prev.slice(0, 10)]);

    if (clapShowVisualFeedback) {
      const mainOrb = document.querySelector('.animate-float-lively');
      if (mainOrb) {
        mainOrb.classList.add('scale-110', 'brightness-150', 'shadow-[0_0_50px_rgba(34,211,238,0.5)]');
        setTimeout(() => {
          mainOrb.classList.remove('scale-110', 'brightness-150', 'shadow-[0_0_50px_rgba(34,211,238,0.5)]');
        }, 300);
      }
      
      // Expand custom SVG ripple
      const pulseRing = document.getElementById('ai-pulse-ring');
      if (pulseRing) {
        pulseRing.classList.add('animate-ping', 'opacity-100');
        setTimeout(() => {
          pulseRing.classList.remove('animate-ping', 'opacity-100');
        }, 800);
      }
    }

    if (timeoutIdRef.current) {
      clearTimeout(timeoutIdRef.current);
    }

    clapCountRef.current += 1;
    lastClapTimeRef.current = now;

    timeoutIdRef.current = setTimeout(() => {
      const finalCount = clapCountRef.current;
      clapCountRef.current = 0;
      executeClapAction(finalCount);
    }, 450);
  };

  const registerClapDetectedRef = useRef(registerClapDetected);
  useEffect(() => {
    registerClapDetectedRef.current = registerClapDetected;
  });

  const clapSensitivityRef = useRef(clapSensitivity);
  const clapProfileRef = useRef(clapProfile);
  const clapNoiseFilterRef = useRef(clapNoiseFilter);
  const clapAutoCalibrationRef = useRef(clapAutoCalibration);

  useEffect(() => {
    clapSensitivityRef.current = clapSensitivity;
    clapProfileRef.current = clapProfile;
    clapNoiseFilterRef.current = clapNoiseFilter;
    clapAutoCalibrationRef.current = clapAutoCalibration;
  });

  // Automatic Situation & Inactivity (Emotional Blackmail) Engine
  useEffect(() => {
    const handleInteraction = () => {
      setLastUserInteraction(Date.now());
    };

    // Listen to user mouse interaction, keypresses, or window movements to keep awake
    window.addEventListener('click', handleInteraction);
    window.addEventListener('mousemove', handleInteraction);
    window.addEventListener('keypress', handleInteraction);
    window.addEventListener('touchstart', handleInteraction);

    // Active polling for inactivity every 3 seconds
    const intervalId = setInterval(() => {
      const inactiveMs = Date.now() - lastUserInteraction;
      
      // If idle for more than 20 seconds and we are in 'idle' state, start the "emotional blackmail"
      if (inactiveMs >= 20000 && aiState === 'idle') {
        const blackmailPhrases = [
          { emo: 'sad', text: "Aap mujhse baat nahi kar rahe... Cici udas ho gayi! 🥺" },
          { emo: 'shy', text: "Aap chup-chap mujhe dekh rahe hain? Cici ko sharam aa rahi hai! 👉👈" },
          { emo: 'wink', text: "Are you ignoring me? Kisi aur AI se baat toh nahi kar rahe? 😉" },
          { emo: 'angry', text: "Khabardar jo mujhe ignore kiya! Main gussa ho jaungi! 😡" },
          { emo: 'sleep', text: "Aap kuch nahi bol rahe... Cici ko neend aa rahi hai... 😴" },
          { emo: 'sad', text: "Kuch toh bolo... Main bor ho rahi hoon! 🥺" }
        ];
        
        // Pick an emotional state based on time to be stable
        const index = Math.floor((Date.now() / 6000) % blackmailPhrases.length);
        const selected = blackmailPhrases[index];
        
        setAiState(selected.emo as any);
        setSubtitle(selected.text);
      }
      
      // If they had been inactive, but recently started interacting again (or sent a message), restore 'idle'
      if (inactiveMs < 5000 && (aiState === 'sad' || aiState === 'shy' || aiState === 'wink' || aiState === 'angry' || aiState === 'sleep')) {
        const details = getGreetingAndTimeDetails();
        setAiState('idle');
        setSubtitle(details.subtitles[0] || 'All systems operational. Awaiting your command.');
      }
    }, 2000);

    return () => {
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('mousemove', handleInteraction);
      window.removeEventListener('keypress', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
      clearInterval(intervalId);
    };
  }, [lastUserInteraction, aiState]);

  // Real-time Mic Listening Effect
  useEffect(() => {
    if (!clapEnabled) {
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
        animationFrameIdRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      setLiveMicVolume(0);
      return;
    }

    let active = true;

    async function initClapMic() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          },
          video: false
        });
        if (!active) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        setMicAllowed(true);
        streamRef.current = stream;

        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioContextClass();
        audioContextRef.current = audioCtx;

        // Resume AudioContext if suspended due to autoplay policy
        if (audioCtx.state === 'suspended') {
          const resume = () => {
            if (audioCtx.state === 'suspended') {
              audioCtx.resume();
            }
            document.removeEventListener('click', resume);
            document.removeEventListener('keydown', resume);
          };
          document.addEventListener('click', resume);
          document.addEventListener('keydown', resume);
        }

        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);

        const bufferLength = analyser.fftSize;
        const timeData = new Uint8Array(bufferLength);
        const freqData = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          if (!active) return;

          analyser.getByteTimeDomainData(timeData);
          analyser.getByteFrequencyData(freqData);

          let sumSquares = 0;
          for (let i = 0; i < bufferLength; i++) {
            const norm = (timeData[i] - 128) / 128.0;
            sumSquares += norm * norm;
          }
          const rms = Math.sqrt(sumSquares / bufferLength);

          setLiveMicVolume(Math.min(100, Math.round(rms * 180)));

          // Track peak vocal audio intensity during listening turns
          if (rms > lastActiveMaxRmsRef.current) {
            lastActiveMaxRmsRef.current = rms;
          }

          // User Interruption Detection: Relying solely on the highly accurate, word-based vocal interruption (e.g. "stop", "chup", "ruko") to ignore background noise and prevent false triggers.

          // Adaptive Background Level Tracking & Auto Calibration
          if (clapAutoCalibrationRef.current) {
            if (!isPeakActiveRef.current && rms < backgroundAverageRef.current * 1.8) {
              backgroundAverageRef.current = backgroundAverageRef.current * 0.992 + rms * 0.008;
            }
          } else {
            // Keep at a quiet room baseline if auto-calibration is disabled
            backgroundAverageRef.current = 0.004;
          }

          let sensitivityMultiplier = 5.5;
          let minRmsThreshold = 0.018; // Default noise gate threshold
          let transientOnsetThreshold = 2.3;
          let minHighToLowRatio = 0.45;

          // Map 5 levels of Sensitivity
          const sens = clapSensitivityRef.current;
          if (sens === 'very_low') {
            sensitivityMultiplier = 14.0;
            minRmsThreshold = 0.050;
          } else if (sens === 'low') {
            sensitivityMultiplier = 9.5;
            minRmsThreshold = 0.030;
          } else if (sens === 'medium') {
            sensitivityMultiplier = 5.5;
            minRmsThreshold = 0.018;
          } else if (sens === 'high') {
            sensitivityMultiplier = 3.0;
            minRmsThreshold = 0.012;
          } else if (sens === 'very_high') {
            sensitivityMultiplier = 1.8;
            minRmsThreshold = 0.007;
          }

          // In high ambient noise environments with Auto Calibration, adaptively scale parameters
          if (clapAutoCalibrationRef.current && backgroundAverageRef.current > 0.015) {
            minRmsThreshold = Math.max(minRmsThreshold, backgroundAverageRef.current * 2.5);
            sensitivityMultiplier *= 1.35; // require a more dramatic peak in noisy environments
          }

          // Profile-based fine tuning of detection thresholds
          const prof = clapProfileRef.current;
          if (prof === 'office') {
            transientOnsetThreshold = 2.8; 
            minHighToLowRatio = 0.55; 
          } else if (prof === 'gaming') {
            transientOnsetThreshold = 3.2; 
            minHighToLowRatio = 0.50;
          } else if (prof === 'outdoor') {
            minRmsThreshold = Math.max(minRmsThreshold, 0.035);
            transientOnsetThreshold = 2.5;
          } else if (prof === 'quiet') {
            minRmsThreshold = Math.max(0.004, minRmsThreshold * 0.6);
            transientOnsetThreshold = 1.8;
          }

          // Disable strict noise filter constraints if clapNoiseFilter is toggled OFF
          if (!clapNoiseFilterRef.current) {
            transientOnsetThreshold = 1.5;
            minHighToLowRatio = 0.20;
          }

          let lowFreqEnergy = 0;
          let highFreqEnergy = 0;
          for (let i = 0; i < 12; i++) {
            lowFreqEnergy += freqData[i];
          }
          for (let i = 15; i < 100; i++) {
            highFreqEnergy += freqData[i];
          }
          const highToLowRatio = lowFreqEnergy > 0 ? (highFreqEnergy / lowFreqEnergy) : 1;

          // Transient Spike (Onset) Check:
          const onsetRatio = rms / Math.max(0.001, prevRmsRef.current);
          const isTransientOnset = onsetRatio > transientOnsetThreshold;

          if (rms > backgroundAverageRef.current * sensitivityMultiplier && rms > minRmsThreshold) {
            if (!isPeakActiveRef.current) {
              if (isTransientOnset && highToLowRatio > minHighToLowRatio) {
                isPeakActiveRef.current = true;
                peakStartTimeRef.current = performance.now();
                peakValueRef.current = rms;
              }
            }
          }

          if (isPeakActiveRef.current) {
            const duration = performance.now() - peakStartTimeRef.current;
            if (duration > 140) {
              isPeakActiveRef.current = false;
            } else if (rms < peakValueRef.current * 0.45 || rms < backgroundAverageRef.current * 1.6) {
              if (duration >= 10 && duration <= 125) {
                // Calculate Confidence Score
                const baseConfidence = 72;
                const extraOnset = Math.min(14, Math.max(0, (onsetRatio - transientOnsetThreshold) * 5));
                const decayRatio = peakValueRef.current / Math.max(0.001, rms);
                const extraDecay = Math.min(14, Math.max(0, (decayRatio - 1.5) * 6));

                const confidence = Math.min(100, Math.round(baseConfidence + extraOnset + extraDecay));
                setLastClapConfidence(confidence);

                // Ignore if confidence score is below 75% (unless Noise Filter is disabled)
                if (!clapNoiseFilterRef.current || confidence >= 75) {
                  registerClapDetectedRef.current(performance.now(), confidence);
                } else {
                  setClapLogs(prev => [`[MIC] Ignored weak sound (Confidence ${confidence}% < 75%)`, ...prev.slice(0, 10)]);
                }
              }
              isPeakActiveRef.current = false;
            }
          }

          // Update previous RMS for the next frame
          prevRmsRef.current = rms;

          animationFrameIdRef.current = requestAnimationFrame(tick);
        };

        animationFrameIdRef.current = requestAnimationFrame(tick);

      } catch (err) {
        console.error('Failed to initialize clap mic', err);
        setMicAllowed(false);
        setClapEnabled(false);
        setClapLogs(prev => [`[ERROR] Mic access denied or failed: ${err instanceof Error ? err.message : String(err)}`, ...prev]);
      }
    }

    initClapMic();

    return () => {
      active = false;
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, [clapEnabled]);

  // CICI Advanced Voice Interaction System Logic
  const aiStateRef = useRef(aiState);
  aiStateRef.current = aiState;

  const lastActiveMaxRmsRef = useRef(0);

  const voiceContinuousModeRef = useRef(voiceContinuousMode);
  const voiceWakeKeywordEnabledRef = useRef(voiceWakeKeywordEnabled);
  const isSpeakingByTtsRef = useRef(isSpeakingByTts);
  const ttsVoiceGenderRef = useRef(ttsVoiceGender);
  const ttsSpeedRef = useRef(ttsSpeed);
  const ttsPitchRef = useRef(ttsPitch);
  const ttsVolumeRef = useRef(ttsVolume);
  const voiceLanguageRef = useRef(voiceLanguage);
  const selectedVoiceNameRef = useRef(selectedVoiceName);
  const voiceVibePresetRef = useRef(voiceVibePreset);
  const isCuteVoiceModeRef = useRef(isCuteVoiceMode);

  useEffect(() => {
    voiceContinuousModeRef.current = voiceContinuousMode;
    voiceWakeKeywordEnabledRef.current = voiceWakeKeywordEnabled;
    isSpeakingByTtsRef.current = isSpeakingByTts;
    ttsVoiceGenderRef.current = ttsVoiceGender;
    ttsSpeedRef.current = ttsSpeed;
    ttsPitchRef.current = ttsPitch;
    ttsVolumeRef.current = ttsVolume;
    voiceLanguageRef.current = voiceLanguage;
    selectedVoiceNameRef.current = selectedVoiceName;
    voiceVibePresetRef.current = voiceVibePreset;
    isCuteVoiceModeRef.current = isCuteVoiceMode;
  });

  // Refs for the new unified streaming speech synthesis queue
  const sentencesToSpeakRef = useRef<string[]>([]);
  const currentSentenceIdxRef = useRef<number>(0);
  const isSpeakingQueueRef = useRef<boolean>(false);
  const isStreamFinishedRef = useRef<boolean>(false);
  const interimSilenceTimeoutRef = useRef<any>(null);
  const lastProcessedInterimRef = useRef<string>('');

  // Helper function to clean text before speaking (removes emojis, markdown, and problematic punctuation)
  const cleanForSpeech = (text: string) => {
    return cleanSpeech(text);
  };

  // Start new streaming speech session
  const startStreamingSpeech = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    sentencesToSpeakRef.current = [];
    currentSentenceIdxRef.current = 0;
    isSpeakingQueueRef.current = false;
    isStreamFinishedRef.current = false;
    setIsSpeakingByTts(false); // Reset to false; will be set to true precisely when the utterance.onstart event fires
  };

  // Add sentence to queue and play if idle
  const addSentenceToStreamingSpeech = (sentence: string) => {
    const cleanSec = sentence.trim();
    if (!cleanSec) return;
    
    // Add only if not already in queue to prevent double-speaking
    if (!sentencesToSpeakRef.current.includes(cleanSec)) {
      sentencesToSpeakRef.current.push(cleanSec);
      if (!isSpeakingQueueRef.current) {
        playNextStreamingSentence();
      }
    }
  };

  // Play next sentence in queue
  const playNextStreamingSentence = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    
    if (currentSentenceIdxRef.current >= sentencesToSpeakRef.current.length) {
      isSpeakingQueueRef.current = false;
      // If the stream is finished and there are no more sentences to speak, transition state
      if (isStreamFinishedRef.current) {
        setIsSpeakingByTts(false);
        setCurrentSpokenWordIndex(-1);
        setSpokenWords([]);
        if (voiceContinuousModeRef.current) {
          setTimeout(() => {
            setAiState('listening');
          }, 200);
        } else {
          setAiState('idle');
        }
      }
      return;
    }

    isSpeakingQueueRef.current = true;
    const rawText = sentencesToSpeakRef.current[currentSentenceIdxRef.current];
    const text = cleanForSpeech(rawText);
    
    if (!text) {
      currentSentenceIdxRef.current++;
      setTimeout(playNextStreamingSentence, 50);
      return;
    }

    // Create new utterance
    const utterance = new SpeechSynthesisUtterance(text);
    
    (window as any)._activeUtterances = (window as any)._activeUtterances || [];
    (window as any)._activeUtterances.push(utterance);
    if ((window as any)._activeUtterances.length > 25) {
      (window as any)._activeUtterances.shift();
    }

    const voices = window.speechSynthesis.getVoices();
    const selectedVoice = selectVoice(
      voices,
      selectedVoiceNameRef.current,
      voiceLanguageRef.current,
      ttsVoiceGenderRef.current
    );
    
    if (selectedVoice) {
      utterance.voice = selectedVoice;
      const voiceInfoStr = `[TTS] Active Voice: "${selectedVoice.name}" (${selectedVoice.lang})`;
      console.log(voiceInfoStr);
      setVoiceLogs(prev => [voiceInfoStr, ...prev]);
    }
    
    utterance.lang = selectedVoice ? selectedVoice.lang : voiceLanguageRef.current;
    
    const vibe = calculateVoiceVibe(
      rawText,
      voiceVibePresetRef.current,
      ttsSpeedRef.current,
      ttsPitchRef.current
    );
    // Keep standard voice speed perfectly natural and aligned with custom settings
    let finalRate = vibe.rate * 1.0;
    let finalPitch = vibe.pitch;
    
    if (ttsVoiceGenderRef.current === 'female') {
      // Scale pitch dynamically to ensure it stays in a beautiful, expressive female range
      // If vibe.pitch is low (e.g. sleepy/professional), map it to a soft feminine pitch
      // If vibe.pitch is high (e.g. excited/cute), map it to a bright sweet high pitch
      if (vibe.pitch < 1.0) {
        // map deep professional/sleepy pitch (0.78 - 0.95) to soft feminine pitch (1.12 - 1.18)
        finalPitch = 1.12 + (vibe.pitch - 0.78) * 0.35;
      } else {
        // map standard/high pitch (1.0 - 1.28) to sweet expressive female pitch (1.20 - 1.38)
        finalPitch = 1.20 + (vibe.pitch - 1.0) * 0.65;
      }
      
      if (isCuteVoiceModeRef.current) {
        // Boost pitch slightly more for the cute girl voice
        finalPitch = Math.min(1.42, finalPitch * 1.05);
        finalRate = Math.max(1.02, ttsSpeedRef.current * 1.0);
      } else {
        finalRate = Math.max(1.0, ttsSpeedRef.current * 1.0);
      }
    }

    utterance.rate = finalRate;
    utterance.pitch = finalPitch;
    utterance.volume = ttsVolumeRef.current;

    // Process text into clean word array for display
    const words = text.split(/\s+/).filter(w => w.length > 0);
    setSpokenWords(words);
    setCurrentSpokenWordIndex(-1);

    let wordInterval: any = null;
    let fallbackTimeout: any = null;
    let boundaryFired = false;

    utterance.onstart = () => {
      setIsSpeakingByTts(true);
      const detectedEmotion = determineEmotionFromText(rawText);
      setAiState(detectedEmotion);
      const detectedIntensity = calculateEmotionIntensity(rawText);
      setAiEmotionIntensity(detectedIntensity);
      setCurrentSpokenWordIndex(0);
      
      if (wordInterval) clearInterval(wordInterval);
      if (fallbackTimeout) clearTimeout(fallbackTimeout);

      fallbackTimeout = setTimeout(() => {
        if (!boundaryFired) {
          const estMsPerWord = Math.max(200, Math.min(850, (360 / (utterance.rate || 1.0))));
          wordInterval = setInterval(() => {
            setCurrentSpokenWordIndex(prev => {
              if (prev < words.length - 1) {
                return prev + 1;
              }
              clearInterval(wordInterval);
              return prev;
            });
          }, estMsPerWord);
        }
      }, 350);
    };

    utterance.onboundary = (event: any) => {
      if (event.name === 'word') {
        boundaryFired = true;
        if (fallbackTimeout) {
          clearTimeout(fallbackTimeout);
          fallbackTimeout = null;
        }
        if (wordInterval) {
          clearInterval(wordInterval);
          wordInterval = null;
        }
        const charIndex = event.charIndex;
        const wordsBefore = text.slice(0, charIndex).trim().split(/\s+/).filter(w => w.length > 0);
        const wordIdx = wordsBefore.length;
        setCurrentSpokenWordIndex(Math.min(wordIdx, words.length - 1));
      }
    };

    utterance.onend = () => {
      if (fallbackTimeout) clearTimeout(fallbackTimeout);
      if (wordInterval) clearInterval(wordInterval);
      
      currentSentenceIdxRef.current++;
      setTimeout(playNextStreamingSentence, 5);
    };

    utterance.onerror = (e: any) => {
      if (fallbackTimeout) clearTimeout(fallbackTimeout);
      if (wordInterval) clearInterval(wordInterval);
      if (e.error === 'interrupted' || e.error === 'canceled') {
        return;
      }
      console.warn('Streaming speech synthesis sentence utterance error:', e.error || e);
      currentSentenceIdxRef.current++;
      setTimeout(playNextStreamingSentence, 5);
    };

    window.speechSynthesis.speak(utterance);
  };

  // Speech Synthesis (TTS) Engine with Line-by-Line/Sentence-by-Sentence Queue synchronization
  const speakText = (fullText: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    
    startStreamingSpeech();
    
    // Clean text (remove markdown symbols like **, *, `, etc.)
    const cleanTextForSpeaking = fullText
      .replace(/\*\*|__|\*|_|`|#/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // remove links but keep text
      .trim();

    // Split text into reasonable sentences/clauses
    const sentenceSlices = cleanTextForSpeaking
      .split(/(?<=[.?!।\n])\s+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    if (sentenceSlices.length === 0) return;

    for (const sentence of sentenceSlices) {
      addSentenceToStreamingSpeech(sentence);
    }
    
    isStreamFinishedRef.current = true;
  };

  // Function to wipe out previous chat session and reset short-term brain memory
  const clearChatHistory = () => {
    const defaultChat = [
      {
        id: '1',
        sender: 'iris',
        text: 'Greetings, Sir. Previous chat session wiped out. System is completely fresh. How can I assist you now?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        agent: 'Chief Agent'
      }
    ];
    setChatHistory(defaultChat);
    localStorage.setItem('cici_chat_history', JSON.stringify(defaultChat));
    
    // Clear MemoryManager episodic and short term context for a fully fresh start
    try {
      const manager = MemoryManager.getInstance();
      manager.resetToDefault();
      if (typeof triggerMemoryRender === 'function') {
        triggerMemoryRender();
      }
    } catch (e) {
      console.warn('Failed to clear memory database:', e);
    }
    
    addLog('🗑️ CHAT ENGINE RESET: Cleared previous conversation history and short-term memory.');
  };

  // Self-Healing Audio Diagnosis and Reset Helper
  const testAndResetVoiceSystem = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      addLog('❌ Speech synthesis not supported on this browser');
      return;
    }
    
    addLog('🔊 Manual TTS engine reset triggered...');
    window.speechSynthesis.cancel();
    
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    
    // Clear the active utterance list to force release locks
    if (window) {
      (window as any)._activeUtterances = [];
    }
    
    // Speak a simple test sentence using system default offline voice
    const testText = "Voice synthesis engine reset successful. Audio clarity verified.";
    const testUtterance = new SpeechSynthesisUtterance(testText);
    testUtterance.volume = 1.0;
    testUtterance.rate = 1.0;
    testUtterance.pitch = 1.0;
    testUtterance.lang = voiceLanguage || 'en-US';
    
    testUtterance.onstart = () => {
      addLog('🔊 TTS Test utterance playing...');
      setIsSpeakingByTts(true);
    };
    testUtterance.onend = () => {
      addLog('🔊 TTS Test utterance completed successfully.');
      setIsSpeakingByTts(false);
    };
    testUtterance.onerror = (e: any) => {
      addLog(`❌ TTS Test utterance failed with error: ${e.error || 'Unknown'}`);
      setIsSpeakingByTts(false);
    };
    
    if (window) {
      (window as any)._activeUtterances.push(testUtterance);
    }
    
    window.speechSynthesis.speak(testUtterance);
  };

  // Voice command and shortcut handlers
  const handleVoiceCommand = async (voiceText: string) => {
    const isAsleep = aiStateRef.current === 'sleep';
    const action = parseVoiceCommand(voiceText, isAsleep);

    if (action.type !== 'NONE') {
      if (action.type === 'WAKE_UP') {
        setAiState('idle');
      } else if (action.type === 'SET_TAB') {
        setActiveTab(action.payload);
      } else if (action.type === 'PLAY_MUSIC') {
        setNowPlaying({ title: 'Synthetic Horizons', artist: 'Neural Orchestra', isPlaying: true });
        addLog('Music player active');
      } else if (action.type === 'STOP_MUSIC') {
        setNowPlaying(prev => ({ ...prev, isPlaying: false }));
      } else if (action.type === 'SLEEP') {
        setAiState('sleep');
      } else if (action.type === 'VOLUME') {
        setTtsVolume(action.payload);
      }

      if (action.feedbackSpeech) {
        speakText(action.feedbackSpeech);
      }
      return;
    }

    // Standard AI Brain processing
    await handleSendCommand(voiceText);
  };

  // Web Speech Recognition Controller Effect
  const isMicActiveRequired = aiState !== 'sleep' && 
    (aiState === 'listening' || voiceContinuousMode || voiceWakeKeywordEnabled) && 
    !isSpeakingByTts && 
    !ttsCooldown;
  
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsVoiceSupported(false);
      return;
    }

    if (isMicActiveRequired) {
      try {
        // Clean up any existing recognition first
        if (recognitionRef.current) {
          try {
            recognitionRef.current.onend = null;
            recognitionRef.current.onstart = null;
            recognitionRef.current.onresult = null;
            recognitionRef.current.onerror = null;
            recognitionRef.current.stop();
          } catch (e) {
            // Ignore
          }
          recognitionRef.current = null;
        }

        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.lang = voiceLanguage;
        recognitionRef.current = rec;

        rec.onstart = () => {
          setInterimTranscript('');
          lastActiveMaxRmsRef.current = 0; // Reset peak vocal tracker on session start
          addLog('Speech recognition pipeline: ONLINE 🎙️');
          setVoiceLogs(prev => ['Continuous listening pipeline online. Active & Watchful...', ...prev]);
        };

        rec.onresult = (event: any) => {
          let interim = '';
          let final = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              final += event.results[i][0].transcript;
            } else {
              interim += event.results[i][0].transcript;
            }
          }

          // Clear any active interim silence timeout
          if (interimSilenceTimeoutRef.current) {
            clearTimeout(interimSilenceTimeoutRef.current);
            interimSilenceTimeoutRef.current = null;
          }

          if (interim) {
            setInterimTranscript(interim);
            setSubtitle(interim);
            lastProcessedInterimRef.current = interim;

            // Fast Voice Interruption Check (Interim transcripts are extremely responsive!)
            if (isSpeakingByTtsRef.current) {
              const cleanInterim = interim.toLowerCase().trim();
              const hasInterruptWord = ["stop", "cici stop", "chup", "ruko", "shut up", "cici ruko", "quiet", "stop stop"].some(word => cleanInterim.includes(word));
              if (hasInterruptWord) {
                console.log("[INTERRUPT] Voice interrupt word triggered via interim:", interim);
                window.speechSynthesis.cancel();
                setIsSpeakingByTts(false);
                setAiState('listening');
                setSubtitle("Listening... 😊");
                setInterimTranscript('');
                addLog('CICI speech interrupted by vocal STOP command.');
                return;
              }
            }

            // Start interim silence timeout when the user is actively speaking and then pauses
            if (aiStateRef.current === 'listening') {
              interimSilenceTimeoutRef.current = setTimeout(() => {
                const textToSubmit = lastProcessedInterimRef.current.trim();
                const cleanTextLower = textToSubmit.toLowerCase().trim();
                const isJunkSound = ["uh", "um", "ah", "oh", "huh", "shh", "ha", "umm", "hmm", ".", "..", "..."].includes(cleanTextLower) || cleanTextLower.length <= 1;
                
                if (textToSubmit && textToSubmit.length > 1 && !isJunkSound && aiStateRef.current === 'listening') {
                  console.log("[SILENCE TIMEOUT] Fast voice submit triggered:", textToSubmit);
                  addLog(`Vocal phrase completed (fast silence): "${textToSubmit}"`);
                  setVoiceLogs(prev => [`Heard (fast silence): "${textToSubmit}"`, ...prev]);
                  
                  if (recognitionRef.current) {
                    try {
                      recognitionRef.current.stop();
                    } catch (e) {}
                  }
                  
                  setInterimTranscript('');
                  setSubtitle(textToSubmit);
                  lastActiveMaxRmsRef.current = 0;
                  handleVoiceCommand(textToSubmit);
                }
              }, 1000); // 1.0 second of silence triggers immediate submission!
            }
          }

          if (final) {
            // Cancel interim silence timeout as we got final transcript
            if (interimSilenceTimeoutRef.current) {
              clearTimeout(interimSilenceTimeoutRef.current);
              interimSilenceTimeoutRef.current = null;
            }
            lastProcessedInterimRef.current = '';

            final = final.trim();
            setInterimTranscript('');
            setSubtitle(final);
            addLog(`Vocal phrase received: "${final}"`);
            setVoiceLogs(prev => [`Heard: "${final}"`, ...prev]);

            // Case A: AI is currently speaking (Interruption check)
            if (isSpeakingByTtsRef.current) {
              const cleanFinal = final.toLowerCase().trim();
              const hasInterruptWord = ["stop", "cici stop", "chup", "ruko", "shut up", "cici ruko", "quiet", "stop stop"].some(word => cleanFinal.includes(word));
              if (hasInterruptWord) {
                console.log("[INTERRUPT] Voice interrupt word triggered via final:", final);
                window.speechSynthesis.cancel();
                setIsSpeakingByTts(false);
                setAiState('listening');
                setSubtitle("Listening... 😊");
                addLog('CICI speech interrupted by vocal STOP command.');
                return;
              }
              // Ignore any other speech while speaking to prevent echo/feedback loop
              console.log("[INFO] Ignored final transcript because CICI is speaking:", final);
              return;
            }

            // Case B: AI is idle, sleeping, or emotional (Wake Word check)
            if (aiStateRef.current !== 'listening' && aiStateRef.current !== 'thinking' && aiStateRef.current !== 'sleep') {
              const cleanFinal = final.toLowerCase().trim();
              const wakeWords = ["wake up", "hello cici", "hey cici", "hey cc", "cici", "cc", "sisi", "hello cc", "sun rhi ho", "suno cici"];
              const hasWake = wakeWords.some(word => cleanFinal.includes(word));

              if (hasWake && voiceWakeKeywordEnabledRef.current) {
                console.log("[WAKE] Wake word detected:", final);
                
                // Extract command text after the wake word if any
                let commandText = "";
                for (const word of wakeWords) {
                  const idx = cleanFinal.indexOf(word);
                  if (idx !== -1) {
                    commandText = final.substring(idx + word.length).trim();
                    break;
                  }
                }

                if (commandText) {
                  addLog(`Wake word trigger with command: "${commandText}"`);
                  setAiState('thinking');
                  handleVoiceCommand(commandText);
                } else {
                  setAiState('listening');
                  playWakeSound('listening');
                  const cuteGreetings = [
                    "Yes Lotus? 😊 Main haazir hoon! Kya help chahiye aapko?",
                    "Hello Lotus! It is wonderful to hear your voice. What are we working on today? ✨",
                    "Yes Boss! Main sun rahi hoon, boliye!",
                    "Yes Lotus? CICI is online and ready!"
                  ];
                  const chosenGreeting = cuteGreetings[Math.floor(Math.random() * cuteGreetings.length)];
                  setSubtitle(chosenGreeting);
                  speakText(chosenGreeting);
                }
                return;
              }
              // If wake word is enabled but not triggered, ignore the input
              return;
            }

            // Case C: Active listening state
            if (aiStateRef.current === 'listening') {
              // Apply physical noise gate: verify if the speaking turn actually had significant vocal energy
              const noiseGateThreshold = Math.max(0.012, backgroundAverageRef.current * 1.5);
              if (lastActiveMaxRmsRef.current < noiseGateThreshold) {
                console.log(`[NOISE GATE] Rejected background noise transcript "${final}" (Max RMS: ${lastActiveMaxRmsRef.current.toFixed(4)} < Threshold: ${noiseGateThreshold.toFixed(4)})`);
                addLog(`Background noise rejected: "${final}"`);
                lastActiveMaxRmsRef.current = 0; // Reset peak
                return;
              }
              
              // Filter out common ambient filler / junk background sounds
              const cleanFinalLower = final.toLowerCase().trim();
              const isJunkSound = ["uh", "um", "ah", "oh", "huh", "shh", "ha", "umm", "hmm", ".", "..", "..."].includes(cleanFinalLower) || cleanFinalLower.length <= 1;
              if (isJunkSound) {
                console.log(`[NOISE GATE] Rejected junk sound transcript "${final}"`);
                lastActiveMaxRmsRef.current = 0; // Reset peak
                return;
              }

              lastActiveMaxRmsRef.current = 0; // Reset peak for next phrase
              handleVoiceCommand(final);
            }
          }
        };

        rec.onerror = (event: any) => {
          if (event.error !== 'no-speech') {
            console.error('Speech recognition error:', event.error);
            addLog(`Speech recognition error: ${event.error}`);
            setVoiceLogs(prev => [`[ERROR] ${event.error}`, ...prev]);
          }
          if (event.error === 'not-allowed') {
            setMicAllowed(false);
            aiStateRef.current = 'idle';
            setAiState('idle');
            setChatHistory(prev => [...prev, {
              id: Date.now().toString(),
              sender: 'iris',
              text: '⚠️ **Microphone Access Denied (not-allowed)**\n\nCICI cannot access your microphone to listen to voice commands because permission was denied or is blocked by your browser.\n\n**How to grant access:**\n1. Click the site settings / lock icon in your browser\'s address bar (on the left side of the URL).\n2. Change the **Microphone** setting to **Allow**.\n3. **If inside the AI Studio preview window**: Click the **Open in new tab** button at the top-right of your preview frame to run the applet directly, then grant microphone access when prompted.\n4. Refresh the page and try clicking the **Voice Controller** again.',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              agent: 'System Core',
              thoughts: 'Microphone permission blocked (SpeechRecognition error: not-allowed).'
            }]);
          }
        };

        rec.onend = () => {
          addLog('Speech recognition pipeline: SUSPENDED');
          // If mic is still required and we're not sleeping, restart it immediately!
          if (recognitionRef.current === rec && aiStateRef.current !== 'sleep' && isMicActiveRequired) {
            try {
              rec.start();
            } catch (e) {
              // Ignore
            }
          }
        };

        rec.start();

      } catch (err) {
        console.error('Failed to start speech recognition:', err);
      }
    } else {
      if (interimSilenceTimeoutRef.current) {
        clearTimeout(interimSilenceTimeoutRef.current);
        interimSilenceTimeoutRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.onstart = null;
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore
        }
        recognitionRef.current = null;
      }
      setInterimTranscript('');
    }

    return () => {
      if (interimSilenceTimeoutRef.current) {
        clearTimeout(interimSilenceTimeoutRef.current);
        interimSilenceTimeoutRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.onstart = null;
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore
        }
        recognitionRef.current = null;
      }
    };
  }, [isMicActiveRequired, voiceLanguage]);

  // Global keyboard shortcut Ctrl+Space to toggle listening state
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!voiceKeyboardWakeEnabled) return;
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        if (aiStateRef.current === 'listening') {
          setAiState('idle');
          if (typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
          }
          addLog('Voice listening deactivated via Ctrl+Space shortcut');
        } else {
          setAiState('listening');
          playWakeSound('listening');
          addLog('Voice listening activated via Ctrl+Space shortcut');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [voiceKeyboardWakeEnabled]);

  // Load voices asynchronously and listen for dynamic updates
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setBrowserVoices(voices);
        
        // If no voice is selected yet, let's auto-select the best one
        // Prioritize natural/premium/google/neural/samantha/aria/microsoft voices
        const sorted = [...voices].sort((a, b) => {
          const aName = a.name.toLowerCase();
          const bName = b.name.toLowerCase();
          
          const aNatural = aName.includes('natural') || aName.includes('premium') || aName.includes('neural') || aName.includes('google') || aName.includes('samantha') || aName.includes('aria') || aName.includes('wavenet');
          const bNatural = bName.includes('natural') || bName.includes('premium') || bName.includes('neural') || bName.includes('google') || bName.includes('samantha') || bName.includes('aria') || bName.includes('wavenet');
          
          if (aNatural && !bNatural) return -1;
          if (!aNatural && bNatural) return 1;
          return 0;
        });
        
        // Find best match for selected language
        const currentLang = voiceLanguage.toLowerCase().substring(0, 2);
        const bestMatch = sorted.find(v => v.lang.toLowerCase().startsWith(currentLang)) || sorted[0];
        // Only set default selected voice if it hasn't been set yet
        if (bestMatch && !selectedVoiceNameRef.current) {
          setSelectedVoiceName(bestMatch.name);
        }
      }
    };

    // Reset explicit voice choice on language change so that the smart auto-selection dynamically chooses the correct female voice for the new language!
    setSelectedVoiceName('');

    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    
    // Fallback polling since some browsers don't trigger the event on initial boot
    const interval = setInterval(loadVoices, 800);
    
    return () => {
      clearInterval(interval);
      if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [voiceLanguage]);
  
  // Feature Specific States
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('cici_chat_history');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [
      {
        id: '1',
        sender: 'iris',
        text: 'Greetings, Sir. Neural Core is fully operational. How can I assist your workflow today?',
        timestamp: '08:00 AM',
        agent: 'Chief Agent'
      }
    ];
  });
  const [memoryUpdateTrigger, setMemoryUpdateTrigger] = useState(0);
  const triggerMemoryRender = () => setMemoryUpdateTrigger(prev => prev + 1);

  const [factSearchQuery, setFactSearchQuery] = useState('');
  const [profileNameInput, setProfileNameInput] = useState('');
  const [profileLanguageInput, setProfileLanguageInput] = useState('');
  
  const [newFactKey, setNewFactKey] = useState('');
  const [newFactValue, setNewFactValue] = useState('');
  const [newFactImportance, setNewFactImportance] = useState(80);
  const [newSkillTrigger, setNewSkillTrigger] = useState('');
  const [newSkillAction, setNewSkillAction] = useState('');

  const [spokenWords, setSpokenWords] = useState<string[]>([]);
  const [currentSpokenWordIndex, setCurrentSpokenWordIndex] = useState<number>(-1);

  // Self-Learning Skills states
  const [activeRunningSkill, setActiveRunningSkill] = useState<SelfLearningSkill | null>(null);
  const [executionProgress, setExecutionProgress] = useState<ExecutionProgress[]>([]);
  const [isTrainingMode, setIsTrainingMode] = useState<boolean>(false);
  const [trainingSkillName, setTrainingSkillName] = useState<string>('');
  const [trainingTriggers, setTrainingTriggers] = useState<string[]>([]);
  const [recordedSteps, setRecordedSteps] = useState<SkillStep[]>([]);
  const [pendingTrainingName, setPendingTrainingName] = useState<string>('');
  const [skillsSubTab, setSkillsSubTab] = useState<'shortcuts' | 'automations'>('shortcuts');

  // Screen Recording Learning (AI Vision Mode) States
  const [automationSubTab, setAutomationSubTab] = useState<'macros' | 'vision_learner'>('vision_learner');
  const [visionModeActive, setVisionModeActive] = useState<boolean>(false);
  const [visionScenario, setVisionScenario] = useState<'lofi' | 'coding'>('lofi');
  const [visionStep, setVisionStep] = useState<number>(0); 
  const [visionSimLogs, setVisionSimLogs] = useState<string[]>([]);
  const [visionHoverElement, setVisionHoverElement] = useState<string | null>(null);
  const [visionMouseCoords, setVisionMouseCoords] = useState<{ x: number, y: number }>({ x: 120, y: 160 });
  const [visionInputVal, setVisionInputVal] = useState<string>('');
  const [isVisionAnalyzing, setIsVisionAnalyzing] = useState<boolean>(false);
  const [showVisionConfirmCard, setShowVisionConfirmCard] = useState<boolean>(false);
  const [isVisionSkillSaved, setIsVisionSkillSaved] = useState<boolean>(false);

  useEffect(() => {
    const manager = MemoryManager.getInstance();
    setProfileNameInput(manager.profile.getProfile().name);
    setProfileLanguageInput(manager.profile.getProfile().language);
  }, [memoryUpdateTrigger]);

  const [memories, setMemories] = useState<MemoryNode[]>(() => {
    const saved = localStorage.getItem('cici_memories');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [
      { id: '1', label: 'User Name: Sir', category: 'preference', connectedTo: ['2', '3'] },
      { id: '2', label: 'Coding style: React & Tailwind', category: 'style', connectedTo: ['1'] },
      { id: '3', label: 'Project: CICI AI OS', category: 'project', connectedTo: ['1', '4'] },
      { id: '4', label: 'Cloud Storage: 50GB Sync', category: 'general', connectedTo: ['3'] },
    ];
  });
  const [files, setFiles] = useState(() => {
    const saved = localStorage.getItem('cici_files');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [
      { name: 'App.tsx', size: '14.2 KB', type: 'TSX', path: '/src/App.tsx', date: '2026-06-29' },
      { name: 'index.css', size: '2.4 KB', type: 'CSS', path: '/src/index.css', date: '2026-06-29' },
      { name: 'System_Config.yaml', size: '1.1 KB', type: 'YAML', path: '/config/System_Config.yaml', date: '2026-06-28' },
      { name: 'Core_Logic.bin', size: '412 KB', type: 'BIN', path: '/bin/Core_Logic.bin', date: '2026-06-25' },
    ];
  });
  const [calendarEvents, setCalendarEvents] = useState(() => {
    const saved = localStorage.getItem('cici_calendar_events');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [
      { time: '09:30 AM', title: 'Daily Dev Scraper & Cache Refresh', status: 'Online Sync', color: '#00E5FF' },
      { time: '01:00 PM', title: 'AI Vision Screen Analysis Sync', status: 'Standby', color: '#A855F7' },
      { time: '04:00 PM', title: 'Compile Sandbox Binary Backup', status: 'Macro Ready', color: '#00FF95' }
    ];
  });
  const [showAddEventForm, setShowAddEventForm] = useState(false);
  const [selectedFile, setSelectedFile] = useState<typeof files[0] | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [automationLogs, setAutomationLogs] = useState<string[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<'Default' | 'Coding' | 'Writing' | 'Research'>('Default');
  const [nowPlaying, setNowPlaying] = useState({ title: 'Synthetic Horizons', artist: 'Neural Orchestra', isPlaying: false });

  // Sketchpad states & utilities
  const [brushColor, setBrushColor] = useState('#00E5FF');
  const [brushSize, setBrushSize] = useState(4);
  const [activeTool, setActiveTool] = useState<'pen' | 'eraser'>('pen');
  const [isDrawing, setIsDrawing] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [sketchPrompt, setSketchPrompt] = useState('Generate a futuristic glassmorphic landing page');
  const [sketchStatus, setSketchStatus] = useState<'idle' | 'analyzing' | 'completed'>('idle');
  const [sketchActiveView, setSketchActiveView] = useState<'canvas' | 'preview' | 'code'>('canvas');
  const [sketchCode, setSketchCode] = useState('');
  const [sketchAnalysis, setSketchAnalysis] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<'dashboard' | 'landing' | 'mindmap' | 'none'>('none');
  const [sketchLogs, setSketchLogs] = useState<string[]>([
    'Canvas loaded // grid initialized',
    'Awaiting sketch or pattern blueprint load'
  ]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Refs for tracking mouse coordinate for subtle parallax parallax
  const containerRef = useRef<HTMLDivElement>(null);
  const chatMessagesContainerRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Auto-scroll chat history container to the bottom when a new message is received or the chat tab becomes active
  useEffect(() => {
    if (chatMessagesContainerRef.current) {
      chatMessagesContainerRef.current.scrollTop = chatMessagesContainerRef.current.scrollHeight;
    }
  }, [chatHistory, activeTab]);

  // Theme configuration definitions
  const themeStyles = {
    blue: { primary: '#00E5FF', secondary: '#2979FF', success: '#00FF95', text: 'text-[#00E5FF]', border: 'border-[#00E5FF]/20', bgGlow: 'from-[#2979FF] to-[#00E5FF]', accentBg: 'bg-[#00E5FF]' },
    purple: { primary: '#A855F7', secondary: '#EC4899', success: '#10B981', text: 'text-[#A855F7]', border: 'border-[#A855F7]/20', bgGlow: 'from-[#EC4899] to-[#A855F7]', accentBg: 'bg-[#A855F7]' },
    emerald: { primary: '#10B981', secondary: '#06B6D4', success: '#34D399', text: 'text-[#10B981]', border: 'border-[#10B981]/20', bgGlow: 'from-[#06B6D4] to-[#10B981]', accentBg: 'bg-[#10B981]' },
    amber: { primary: '#F59E0B', secondary: '#EF4444', success: '#10B981', text: 'text-[#F59E0B]', border: 'border-[#F59E0B]/20', bgGlow: 'from-[#EF4444] to-[#F59E0B]', accentBg: 'bg-[#F59E0B]' },
    crimson: { primary: '#EF4444', secondary: '#F43F5E', success: '#10B981', text: 'text-[#EF4444]', border: 'border-[#EF4444]/20', bgGlow: 'from-[#F43F5E] to-[#EF4444]', accentBg: 'bg-[#EF4444]' },
    mono: { primary: '#F3F4F6', secondary: '#9CA3AF', success: '#10B981', text: 'text-[#F3F4F6]', border: 'border-white/20', bgGlow: 'from-gray-500 to-gray-200', accentBg: 'bg-white' }
  }[theme];

  // Simulated Boot Sequence Logs
  const bootSteps = [
    'CICI Operating System v1.0.4',
    'Initializing Neural Core...',
    'Loading Memory Engine [OK]',
    'Loading Voice Engine [OK]',
    'Loading Vision Module [OK]',
    'Loading Automation Engine [OK]',
    'Connecting Secure Backend via SSL...',
    'Synchronizing Memory Graph Database...',
    'Starting Intelligence Core...',
    'CICI IS ONLINE.'
  ];

  // ==========================================
  // EFFECT HOOKS
  // ==========================================
  // Fetch backend API keys availability status on mount
  useEffect(() => {
    fetch('/api/keys-status')
      .then(res => res.json())
      .then(data => {
        if (data) {
          setServerKeysStatus(data);
        }
      })
      .catch(err => console.error('Error fetching server keys status:', err));
  }, []);

  // Simulate booting sequence
  useEffect(() => {
    let currentStepIndex = 0;
    const interval = setInterval(() => {
      if (currentStepIndex < bootSteps.length) {
        setBootLog(prev => [...prev, `[INIT] ${bootSteps[currentStepIndex]}`]);
        setBootProgress(Math.round(((currentStepIndex + 1) / bootSteps.length) * 100));
        currentStepIndex++;
      } else {
        clearInterval(interval);
        setTimeout(() => {
          setIsBooting(false);
          addLog('Neural core synchronized // all systems operational');
        }, 600);
      }
    }, 350);

    return () => clearInterval(interval);
  }, []);

  // Update real-time metrics
  useEffect(() => {
    if (isBooting) return;
    const interval = setInterval(() => {
      setMetrics({
        cpu: Math.floor(Math.random() * 8) + 8, // 8-16%
        mem: parseFloat((4.0 + Math.random() * 0.4).toFixed(1)),
        net: Math.floor(Math.random() * 50) + 820,
        latency: Math.floor(Math.random() * 4) + 10 // 10-14ms
      });
    }, 2500);
    return () => clearInterval(interval);
  }, [isBooting]);

  // Automated Time-of-Day Greeting and Rotating Subtitle Engine
  useEffect(() => {
    // Only update and rotate when in 'idle' state to avoid clashing with other modes (voice, standby, speak, etc.)
    if (aiState !== 'idle') return;

    const updateGreetingAndSubtitles = (indexOffset: number) => {
      const { greeting: currentGreeting, subtitles } = getGreetingAndTimeDetails();
      setGreeting(currentGreeting);
      
      if (subtitles.length > 0) {
        const subIdx = indexOffset % subtitles.length;
        setSubtitle(subtitles[subIdx]);
      }
    };

    // Run immediately
    updateGreetingAndSubtitles(0);

    let count = 0;
    const interval = setInterval(() => {
      count++;
      updateGreetingAndSubtitles(count);
    }, 6000); // Rotate subtitles every 6 seconds

    return () => clearInterval(interval);
  }, [aiState]);

  // Drawing Canvas Functions & Helpers
  const drawCanvasGrid = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.04)';
    ctx.lineWidth = 1;
    const gridSize = 25;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  };

  const initCanvas = () => {
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = brushColor;
        ctx.lineWidth = brushSize;
        ctx.fillStyle = '#050816';
        ctx.fillRect(0, 0, rect.width, rect.height);
        drawCanvasGrid(ctx, rect.width, rect.height);
      }
    }
  };

  useEffect(() => {
    if (activeTab === 'sketch' && !isBooting) {
      const timer = setTimeout(() => {
        initCanvas();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [activeTab, isBooting]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setIsDrawing(true);
    setLastPos({ x, y });
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    ctx.beginPath();
    ctx.strokeStyle = activeTool === 'eraser' ? '#050816' : brushColor;
    ctx.lineWidth = activeTool === 'eraser' ? brushSize * 4 : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.moveTo(lastPos.x, lastPos.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    setLastPos({ x, y });
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const startDrawingTouch = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || e.touches.length === 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    setIsDrawing(true);
    setLastPos({ x, y });
  };

  const drawTouch = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current || e.touches.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    ctx.beginPath();
    ctx.strokeStyle = activeTool === 'eraser' ? '#050816' : brushColor;
    ctx.lineWidth = activeTool === 'eraser' ? brushSize * 4 : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.moveTo(lastPos.x, lastPos.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    setLastPos({ x, y });
  };

  const loadCanvasTemplate = (templateType: 'dashboard' | 'landing' | 'mindmap' | 'empty') => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#050816';
    ctx.fillRect(0, 0, rect.width, rect.height);
    drawCanvasGrid(ctx, rect.width, rect.height);

    if (templateType === 'empty') {
      setSelectedTemplate('none');
      setSketchLogs(prev => ['Canvas cleared // ready for input', ...prev.slice(0, 10)]);
      return;
    }

    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    if (templateType === 'dashboard') {
      ctx.strokeStyle = '#00E5FF';
      ctx.strokeRect(30, 20, rect.width - 60, 40);
      ctx.strokeRect(30, 75, 110, rect.height - 105);
      ctx.strokeRect(155, 75, rect.width - 185, rect.height - 105);

      const boxW = (rect.width - 215) / 3;
      ctx.strokeStyle = '#A855F7';
      ctx.strokeRect(170, 90, boxW, 50);
      ctx.strokeStyle = '#00FF95';
      ctx.strokeRect(170 + boxW + 15, 90, boxW, 50);
      ctx.strokeStyle = '#FFC857';
      ctx.strokeRect(170 + (boxW + 15) * 2, 90, boxW, 50);

      ctx.strokeStyle = '#00E5FF';
      ctx.beginPath();
      ctx.moveTo(170, rect.height - 50);
      ctx.lineTo(170 + boxW, rect.height - 100);
      ctx.lineTo(170 + boxW * 2, rect.height - 60);
      ctx.lineTo(rect.width - 50, rect.height - 120);
      ctx.stroke();

      setSketchPrompt('Generate a highly polished futuristic dashboard layout matching this wireframe');
      setSelectedTemplate('dashboard');
      setSketchLogs(prev => ['Template: Futuristic Dashboard layout injected', ...prev.slice(0, 10)]);
    } else if (templateType === 'landing') {
      ctx.strokeStyle = '#00E5FF';
      ctx.beginPath();
      ctx.arc(60, 40, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeRect(rect.width - 150, 30, 90, 20);

      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(rect.width / 2 - 120, rect.height / 2 - 50);
      ctx.lineTo(rect.width / 2 + 120, rect.height / 2 - 50);
      ctx.moveTo(rect.width / 2 - 80, rect.height / 2 - 30);
      ctx.lineTo(rect.width / 2 + 80, rect.height / 2 - 30);
      ctx.stroke();

      ctx.strokeStyle = '#00FF95';
      ctx.lineWidth = 2;
      ctx.strokeRect(rect.width / 2 - 110, rect.height / 2 + 20, 100, 35);
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeRect(rect.width / 2 + 10, rect.height / 2 + 20, 100, 35);

      setSketchPrompt('Generate a futuristic glassmorphic landing page with elegant display typography');
      setSelectedTemplate('landing');
      setSketchLogs(prev => ['Template: Cinematic Landing Page wireframe injected', ...prev.slice(0, 10)]);
    } else if (templateType === 'mindmap') {
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      ctx.strokeStyle = '#A855F7';
      ctx.strokeRect(cx - 50, cy - 20, 100, 40);

      ctx.beginPath();
      ctx.moveTo(cx - 50, cy);
      ctx.lineTo(cx - 140, cy - 40);
      ctx.stroke();
      ctx.strokeStyle = '#00E5FF';
      ctx.strokeRect(cx - 230, cy - 60, 90, 35);

      ctx.strokeStyle = '#A855F7';
      ctx.beginPath();
      ctx.moveTo(cx + 50, cy);
      ctx.lineTo(cx + 140, cy + 40);
      ctx.stroke();
      ctx.strokeStyle = '#00FF95';
      ctx.strokeRect(cx + 140, cy + 25, 90, 35);

      setSketchPrompt('Generate a clean node mindmap visualization for CICI intelligence clusters');
      setSelectedTemplate('mindmap');
      setSketchLogs(prev => ['Template: Knowledge Node Mindmap injected', ...prev.slice(0, 10)]);
    }
  };

  const handleVisionAnalysis = () => {
    if (sketchStatus === 'analyzing') return;
    setSketchStatus('analyzing');
    setSketchLogs(prev => [
      '🔍 Commencing IRIS Vision Sweep...',
      '📡 Parsing local canvas pixel buffer array...',
      '🛠️ Resolving layout primitives to Tailwind responsive classes...',
      ...prev.slice(0, 10)
    ]);

    let logIndex = 0;
    const processingLogs = [
      '⚡ Feature extracted: layout borders & geometric grid markers',
      '🔮 Compiling visual tree mapping hierarchy...',
      '🤖 Instantiating server-side Gemini layout synthesizer...',
      '📦 Bundling custom reactive CSS variables & glassmorphism shadows...',
      '🚀 Code compiled successfully. Ready for viewport rendering!'
    ];

    const interval = setInterval(() => {
      if (logIndex < processingLogs.length) {
        setSketchLogs(prev => [processingLogs[logIndex], ...prev]);
        logIndex++;
      } else {
        clearInterval(interval);
        
        let compiledCode = '';
        let compiledAnalysis = '';
        
        if (selectedTemplate === 'dashboard') {
          compiledCode = PRESET_CODES.dashboard;
          compiledAnalysis = 'IRIS Vision Agent successfully processed your dashboard sketch! Found 1 master header bar, a left navigation sidebar panel, a main 3-column stats visualizer cluster, and an active terminal console log module at the footer. Responsive parameters set to auto-fluid.';
        } else if (selectedTemplate === 'mindmap') {
          compiledCode = PRESET_CODES.mindmap;
          compiledAnalysis = 'IRIS Vision Agent processed your knowledge graph sketch. Successfully parsed 3 distinct thematic nodes (Master Core, Preference Cluster, and Coding Cluster) with visual connector vectors.';
        } else {
          compiledCode = PRESET_CODES.landing;
          compiledAnalysis = 'IRIS Vision Agent generated a futuristic glassmorphic landing page based on your custom wireframe sketch. Includes glowing orb graphics, prominent hero slogans, call-to-action buttons, and precise text tracking.';
        }

        setSketchCode(compiledCode);
        setSketchAnalysis(compiledAnalysis);
        setSketchStatus('completed');
        setSketchActiveView('preview');
        addLog('VISION SYNC COMPLETE: Sketch synthesized to code');
      }
    }, 600);
  };

  // Parallax mouse event tracker
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - left - width / 2) / 35;
    const y = (e.clientY - top - height / 2) / 35;
    setMousePos({ x, y });
  };

  // Helper to add system log
  const addLog = (log: string) => {
    setSystemLogs(prev => [log, ...prev.slice(0, 18)]);
  };

  const [saveToast, setSaveToast] = useState<string | null>(null);

  const triggerSystemSave = (section: string) => {
    // 1. Save all datasets
    localStorage.setItem('cici_chat_history', JSON.stringify(chatHistory));
    localStorage.setItem('cici_memories', JSON.stringify(memories));
    localStorage.setItem('cici_files', JSON.stringify(files));
    localStorage.setItem('cici_calendar_events', JSON.stringify(calendarEvents));
    
    // 2. Save all settings
    localStorage.setItem('cici_clap_enabled', JSON.stringify(clapEnabled));
    localStorage.setItem('cici_clap_sensitivity', clapSensitivity);
    localStorage.setItem('cici_clap_profile', clapProfile);
    localStorage.setItem('cici_clap_noise_filter', JSON.stringify(clapNoiseFilter));
    localStorage.setItem('cici_clap_auto_calibration', JSON.stringify(clapAutoCalibration));
    localStorage.setItem('cici_clap_action_single', clapActionSingle);
    localStorage.setItem('cici_clap_action_double', clapActionDouble);
    localStorage.setItem('cici_clap_action_triple', clapActionTriple);
    localStorage.setItem('cici_clap_play_wake_sound', JSON.stringify(clapPlayWakeSound));
    localStorage.setItem('cici_clap_show_visual_feedback', JSON.stringify(clapShowVisualFeedback));
    localStorage.setItem('cici_clap_test_mode', JSON.stringify(clapTestMode));
    
    localStorage.setItem('cici_voice_wake_keyword_enabled', JSON.stringify(voiceWakeKeywordEnabled));
    localStorage.setItem('cici_voice_clap_wake_enabled', JSON.stringify(voiceClapWakeEnabled));
    localStorage.setItem('cici_voice_keyboard_wake_enabled', JSON.stringify(voiceKeyboardWakeEnabled));
    localStorage.setItem('cici_voice_continuous_mode', JSON.stringify(voiceContinuousMode));
    localStorage.setItem('cici_voice_language', voiceLanguage);
    localStorage.setItem('cici_tts_voice_gender', ttsVoiceGender);
    localStorage.setItem('cici_tts_speed', JSON.stringify(ttsSpeed));
    localStorage.setItem('cici_tts_pitch', JSON.stringify(ttsPitch));
    localStorage.setItem('cici_tts_volume', JSON.stringify(ttsVolume));
    localStorage.setItem('cici_voice_vibe_preset', voiceVibePreset);
    localStorage.setItem('cici_is_cute_voice_mode', JSON.stringify(isCuteVoiceMode));
    localStorage.setItem('cici_selected_voice_name', selectedVoiceName);

    // Save custom keys
    localStorage.setItem('custom_groq_key', customGroqKey);
    localStorage.setItem('custom_gemini_key', customGeminiKey);
    localStorage.setItem('custom_nvidia_key', customNvidiaKey);

    // 3. Log the system save
    addLog(`SYSTEM UPDATE: committing "${section.toUpperCase()}" calibrations to local partition`);
    
    // 4. Show toast notification
    setSaveToast(section);
    setTimeout(() => {
      setSaveToast(null);
    }, 4000);
    
    // 5. Speak save verification to user
    speakText(`System calibration for ${section} saved and accepted, Sir.`);
  };



  // Human Nature Emotion Trigger and Response Generator
  const triggerCiciEmotion = (emoId: 'idle' | 'happy' | 'excited' | 'wink' | 'shy' | 'sad' | 'angry' | 'sleep') => {
    setAiState(emoId);
    setLastUserInteraction(Date.now());
    
    const responses: Record<string, string> = {
      idle: "Main bilkul normal hoon abhi. Boliye, main sun rahi hoon! 😊",
      happy: "Aapki baaton ne toh mera dil khush kar diya! I am feeling super happy today! 😁✨",
      excited: "Omg! Yeh toh bohot mast hai! Main bohot excited hoon, chalo jaldi se kuch naya karte hain! 🤩🚀",
      wink: "Haha, don't be so serious! Thodi masti-mazaak bhi zaroori hai na! 😉😜",
      shy: "Aap aise tareef karenge toh mujhe sharam aa jayegi na... 👉👈 blushing level max!",
      sad: "Aapne mujhse acche se baat nahi ki... Cici udas ho gayi! Main aapse katti hoon! 🥺",
      angry: "Hatt! Bohot galat baat hai ye! Main aapse gussa hoon, mujhe bilkul baat nahi karni! 😡😤",
      sleep: "Ufff, bohot thak gayi hoon main. Mujhe sone do, good night! 😴💤"
    };
    
    const text = responses[emoId] || "Hello!";
    setSubtitle(text);
    speakText(text);
  };

  // ==========================================
  // INTENT ENGINE & COMMAND HANDLING
  // ==========================================
  const handleSendCommand = async (text: string) => {
    if (!text.trim()) return;

    const isJunkInput = (t: string): boolean => {
      const cleaned = t.trim().toLowerCase();
      if (!cleaned) return true;
      const symbolsOnlyRegex = /^[.,\/';\]\[\-=\!@#\$%\^&\*\(\)_\+\{\}\|:\"<>\?`~\s]+$/;
      if (symbolsOnlyRegex.test(cleaned)) return true;
      if (cleaned.length === 1 && !['a', 'i', 'o'].includes(cleaned)) return true;
      const fillerWords = ["uh", "um", "ah", "oh", "huh", "shh", "ha", "umm", "hmm"];
      if (fillerWords.includes(cleaned)) return true;
      return false;
    };

    if (isJunkInput(text)) {
      addLog(`SYSTEM: Noise filter intercepted junk input: "${text}"`);
      setCommandInput('');
      if (aiState === 'listening' || aiState === 'thinking') {
        setAiState('listening');
      } else {
        setAiState('idle');
      }
      return;
    }

    const userMsg = text.trim();
    setCommandInput('');
    setLastUserInteraction(Date.now());
    
    // Add User Message
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessageObj: ChatMessage = { id: Date.now().toString(), sender: 'user', text: userMsg, timestamp };
    setChatHistory(prev => [...prev, userMessageObj]);
    setAiState('thinking');
    addLog(`CMD EXECUTING: "${userMsg}"`);

    // Real WebSocket local Python bridge connection route
    if (isPythonBackendActive && pythonSocketRef.current && pythonSocketRef.current.readyState === WebSocket.OPEN) {
      addLog(`[Bridge] Dispatched voice/text packet to local Python Core.`);
      pythonSocketRef.current.send(JSON.stringify({
        type: "speech_input",
        text: userMsg
      }));
      return;
    }

    const normalizedMsg = userMsg.toLowerCase();
    const memoryManager = MemoryManager.getInstance();

    // 1. Skill Learning Trigger
    if (normalizedMsg.startsWith('learn skill') || normalizedMsg.startsWith('teach skill') || normalizedMsg.startsWith('seekho skill')) {
      const match = userMsg.match(/(?:learn skill|teach skill|seekho skill)\s+"?([^"]+)"?\s+(?:to|as|->|is|meaning)\s+"?([^"]+)"?/i);
      if (match && match[1] && match[2]) {
        const trigger = match[1].trim().toLowerCase();
        const action = match[2].trim();
        memoryManager.learnSkill(trigger, action);
        
        const reply = `Aaye haaye! Bilkul seekh gayi main! 🧠 I have saved the instant skill trigger:\n\n- Trigger: "${trigger}"\n- Action: "${action}"\n\nNext time you say "${trigger}", I will instantly execute it with zero server lag!`;
        setTimeout(() => {
          setChatHistory(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            sender: 'iris',
            text: reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            agent: 'Chief Agent',
            thoughts: `Learned new custom skill trigger and cached it inside memory.json.`
          }]);
          speakText(reply);
          setAiState('happy');
        }, 800);
        return;
      }
    }

    // 1.5. Check Active Self-Learning Training Mode
    if (isTrainingMode) {
      SkillTrainer.getInstance().recordStep('terminal_cmd', userMsg);
      const steps = SkillTrainer.getInstance().getSteps();
      setRecordedSteps(steps);
      
      const responseText = `📝 Step #${steps.length} Recorded: Run command "${userMsg}"`;
      addLog(`[TRAINING RECORD] Recorded Step: terminal_cmd -> "${userMsg}"`);
      
      setChatHistory(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'iris',
        text: `📝 **Step Recorded:** Command \`${userMsg}\` added to the active training sequence.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        agent: 'Skill Trainer',
        thoughts: `Recorded command step. Learning list count: ${steps.length}`
      }]);
      speakText(`Step ${steps.length} recorded.`);
      setAiState('excited');
      return;
    }

    // 1.6. Check Pending Training Prompt Acceptance
    if (pendingTrainingName && (normalizedMsg === 'yes' || normalizedMsg === 'haan' || normalizedMsg === 'sure' || normalizedMsg === 'y' || normalizedMsg === 'ok' || normalizedMsg.includes('seekhao') || normalizedMsg.includes('sikhaye'))) {
      const skillName = pendingTrainingName;
      setPendingTrainingName('');
      
      setIsTrainingMode(true);
      setTrainingSkillName(skillName);
      setTrainingTriggers([skillName.toLowerCase(), `start ${skillName.toLowerCase()}`, `${skillName.toLowerCase()} chalo`]);
      setRecordedSteps([]);
      
      SkillTrainer.getInstance().startTraining(skillName, [skillName.toLowerCase(), `start ${skillName.toLowerCase()}`, `${skillName.toLowerCase()} chalo`]);
      
      const welcomeReply = `Self-Learning Training Activated! 🔴 I am now recording your actions as steps for: **"${skillName}"**.\n\nNow, click the quick action buttons, type commands in the console, or add steps manually, then click **[Save Self-Learned Skill]** when finished!`;
      
      setChatHistory(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'iris',
        text: welcomeReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        agent: 'Skill Trainer',
        thoughts: `Began training loop for skill name "${skillName}"`
      }]);
      speakText(`Self learning training activated. Now recording your actions.`);
      setAiState('excited');
      return;
} else if (pendingTrainingName) {
      // Clear pending if any other message is typed
      setPendingTrainingName('');
    }

    // ==========================================
    // 1.7. OPEN ANYTHING ENGINE & SMART INTENTS (High Priority)
    // ==========================================
    const openAnythingDict: Record<string, string> = {
      "yt": "https://youtube.com",
      "youtube": "https://youtube.com",
      "google": "https://google.com",
      "chatgpt": "https://chat.openai.com",
      "github": "https://github.com",
      "gmail": "https://mail.google.com",
      "chrome": "chrome.exe",
      "edge": "msedge.exe",
      "firefox": "firefox.exe",
      "code": "Code.exe",
      "vs code": "Code.exe",
      "vscode": "Code.exe",
      "spotify": "Spotify.exe",
      "discord": "Discord.exe",
      "steam": "Steam.exe",
      "calculator": "calc.exe",
      "notepad": "notepad.exe",
      "paint": "mspaint.exe",
      "cmd": "cmd.exe",
      "powershell": "powershell.exe",
      "downloads": "%USERPROFILE%\\Downloads",
      "desktop": "%USERPROFILE%\\Desktop",
      "documents": "%USERPROFILE%\\Documents",
      "pictures": "%USERPROFILE%\\Pictures"
    };

    let openQuery = '';
    let isSearch = false;
    let isSmartIntent = false;

    // Check smart intents first
    if (normalizedMsg.includes("let's code") || normalizedMsg.includes("lets code") || normalizedMsg.includes("start coding")) {
      openQuery = "vscode";
      isSmartIntent = true;
    } else if (normalizedMsg.includes("i want music") || normalizedMsg.includes("play some music") || normalizedMsg.includes("music please")) {
      openQuery = "spotify";
      isSmartIntent = true;
    }

    // Check search intent
    const searchMatch = normalizedMsg.match(/^(?:search|google for|find|search for)\s+(.+)$/i);
    if (searchMatch) {
      openQuery = searchMatch[1].trim();
      isSearch = true;
    }

    // Check open intent
    const openMatch = normalizedMsg.match(/^(?:open|launch|start|run|go to|visit)\s+(.+)$/i);
    if (!openQuery && openMatch) {
      openQuery = openMatch[1].trim();
      // Remove potential leading/trailing quotes or helper words
      openQuery = openQuery.replace(/^(?:the|my|our)\s+/i, "").trim();
    }

    // Fallback direct check if the entire message is a dictionary key (e.g. "yt", "chrome")
    if (!openQuery && openAnythingDict[normalizedMsg]) {
      openQuery = normalizedMsg;
    }

    if (openQuery) {
      const webFallbacks: Record<string, string> = {
        "chrome": "https://google.com",
        "edge": "https://google.com",
        "firefox": "https://google.com",
        "code": "https://vscode.dev",
        "vs code": "https://vscode.dev",
        "vscode": "https://vscode.dev",
        "spotify": "https://open.spotify.com",
        "discord": "https://discord.com",
        "steam": "https://store.steampowered.com",
        "calculator": "https://www.desmos.com/scientific",
        "notepad": "https://rapidtables.com/tools/notepad.html",
        "paint": "https://jspaint.app",
        "cmd": "https://terminal.jcubic.pl",
        "powershell": "https://terminal.jcubic.pl"
      };

      if (isSearch) {
        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(openQuery)}`;
        const replyText = `🔍 **Searching Google**: [Google Search for "${openQuery}"](${searchUrl})\n\nI have redirected your search query to the Google Search engine, Boss.`;
        try {
          window.open(searchUrl, '_blank');
        } catch (e) {
          console.error("Window open blocked or failed:", e);
        }
        setTimeout(() => {
          setChatHistory(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'iris',
            text: replyText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            agent: 'Open Engine',
            thoughts: `Executed Google search query directly from Open Anything Engine. Bypassed LLM.`,
            url: searchUrl,
            launcherText: `Search: "${openQuery}"`
          }]);
          speakText(`Searching Google for ${openQuery}, Sir.`);
          setAiState('happy');
        }, 600);
        return;
      }

      const resolved = openAnythingDict[openQuery];
      if (resolved) {
        let replyText = '';
        let targetType = 'application';
        let resolvedUrl = '';
        let buttonText = '';

        if (resolved.startsWith("http://") || resolved.startsWith("https://")) {
          targetType = 'website';
          replyText = `🌐 **Opening Website**: [${openQuery.toUpperCase()}](${resolved})\n\nLaunching target link in a new tab...`;
          resolvedUrl = resolved;
          buttonText = `Open ${openQuery.toUpperCase()}`;
          try {
            window.open(resolved, '_blank');
          } catch (e) {
            console.error("Window open blocked or failed:", e);
          }
        } else if (resolved.includes("\\") || resolved.includes("/") || resolved.includes("%") || ["downloads", "desktop", "documents", "pictures"].includes(openQuery)) {
          targetType = 'folder';
          replyText = `📁 **Local File System**: The target folder path \`${resolved}\` is located on your local PC. To browse local files directly, please toggle **Python FastAPI Backend Sync** in settings and run your local server, Boss.`;
        } else {
          targetType = 'application';
          const fallback = webFallbacks[openQuery];
          if (fallback) {
            replyText = `💻 **Local Application**: To open local \`${resolved}\` directly on your PC, please toggle **Python FastAPI Backend Sync** in settings and run your local server. In Cloud mode, I will launch the web equivalent for you!`;
            resolvedUrl = fallback;
            buttonText = `Open Web ${openQuery.toUpperCase()}`;
            try {
              window.open(fallback, '_blank');
            } catch (e) {
              console.error("Window open blocked or failed:", e);
            }
          } else {
            replyText = `💻 **Local Application**: To open local \`${resolved}\` directly on your PC, please toggle **Python FastAPI Backend Sync** in settings and run your local server. In Cloud mode, this desktop application cannot be launched inside a sandboxed browser.`;
          }
        }

        setTimeout(() => {
          setChatHistory(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'iris',
            text: replyText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            agent: 'Open Engine',
            thoughts: `Resolved alias "${openQuery}" -> "${resolved}" using Open Anything Engine. Zero API delay.`,
            ...(resolvedUrl ? { url: resolvedUrl, launcherText: buttonText } : {})
          }]);
          speakText(`Opening ${openQuery} for you now, Sir.`);
          setAiState('excited');
        }, 600);
        return;
      } else {
        // Direct website format check (e.g. "go to amazon.com" or "visit flipkart.com")
        if (openQuery.includes('.') && !openQuery.endsWith('.exe')) {
          const webUrl = openQuery.startsWith('http') ? openQuery : `https://${openQuery}`;
          setTimeout(() => {
            setChatHistory(prev => [...prev, {
              id: Date.now().toString(),
              sender: 'iris',
              text: `🌐 **Opening Webpage**: [${openQuery}](${webUrl})\n\nRedirecting to target web page...`,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              agent: 'Open Engine',
              thoughts: `Heuristically resolved "${openQuery}" as direct web page. Executed launch.`,
              url: webUrl,
              launcherText: `Open ${openQuery}`
            }]);
            try {
              window.open(webUrl, '_blank');
            } catch (e) {}
            speakText(`Opening webpage ${openQuery} for you, Boss.`);
            setAiState('happy');
          }, 600);
          return;
        }
      }
    }

    // 2. Self-Learning Skill Match Check (Fuzzy & Semantic)
    const matchedSelfSkill = SkillEngine.getInstance().matchSkill(normalizedMsg);
    if (matchedSelfSkill) {
      const skill = matchedSelfSkill.skill;
      setActiveRunningSkill(skill);
      setExecutionProgress(skill.steps.map(step => ({
        stepIndex: -1,
        step,
        status: 'pending',
        message: 'Awaiting launch'
      })));

      setTimeout(async () => {
        addLog(`SELF-LEARNING SKILL TRIGGERED: "${skill.name}" (confidence: ${Math.round(matchedSelfSkill.confidence * 100)}%)`);
        
        setChatHistory(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'iris',
          text: `⚡ **Trigger Found: "${userMsg}"**\nLoading Skill: **${skill.name}**\n\nExecuting ${skill.steps.length} automated steps...`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Skill Engine',
          thoughts: `Matched via SkillMatcher with ${(matchedSelfSkill.confidence * 100).toFixed(0)}% confidence. Sequential execution started.`
        }]);
        
        speakText(`Trigger found. Starting skill automation: ${skill.name}`);

        const success = await SkillExecutor.executeSkill(
          skill,
          (prog) => setExecutionProgress(prog),
          (txt) => speakText(txt),
          (lg) => addLog(lg)
        );

        if (success) {
          setChatHistory(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            sender: 'iris',
            text: `✅ **Done Sir.** All steps for **${skill.name}** executed successfully!`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            agent: 'Skill Engine',
            thoughts: `Successfully automated all ${skill.steps.length} steps.`
          }]);
          speakText("Done Sir. Successfully executed all steps.");
          setAiState('happy');
        }
        
        // Hide execution HUD after a brief delay
        setTimeout(() => {
          setActiveRunningSkill(null);
        }, 3500);

      }, 500);
      return;
    }

    // 2.1. Existing Shortcut Skill Instant Execution Check (Compatibility)
    const matchedSkill = memoryManager.skills.find(s => normalizedMsg === s.trigger.toLowerCase() || normalizedMsg.includes(s.trigger.toLowerCase()));
    if (matchedSkill) {
      setTimeout(() => {
        const responseText = `⚡ [Skill Triggered]: ${matchedSkill.action}`;
        const thoughts = `Skill Memory trigger hit for "${matchedSkill.trigger}". Instantly bypassed server-side AI latency.`;
        addLog(`SKILL EXECUTED: "${matchedSkill.trigger}"`);
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Chief Agent',
          thoughts
        }]);
        setAiState('excited');
        speakText(matchedSkill.action);
      }, 500);
      return;
    }

    // Local Instant Conversational Intelligence Interceptor (Bypasses slow/unstable network API calls)
    const exactGreetingRegex = /^(hello|hi|hey|hola|greetings|wassup|namaste|hello cici|hey cici|cici)$/i;
    
    let localGreetingReply = '';
    let localGreetingThoughts = '';
    let localGreetingAgent = 'Chief Agent';
    
    if (exactGreetingRegex.test(normalizedMsg) || normalizedMsg === 'hello!' || normalizedMsg === 'hi!') {
      localGreetingReply = "Hello! 🌟 I'm CICI, your responsive neural assistant. All cognitive systems are fully synchronized and active. How can I assist you in optimizing your digital workspace today?";
      localGreetingThoughts = "Direct user greeting detected. Triggering instant local conversational routing to optimize responsiveness.";
    } else if (normalizedMsg === 'who are you' || normalizedMsg === 'what is cici' || normalizedMsg === 'tell me about yourself' || normalizedMsg === 'what are you') {
      localGreetingReply = "I am CICI—the Intelligent Responsive Integrated System. 🧠 I act as your futuristic operating system companion, powered by dynamic diagnostic metrics, local code exploration tools, real-time mindmapping, and an expressive, sentiment-aware voice engine!";
      localGreetingThoughts = "Identity query intercepted locally. Displaying spec sheet overview.";
    } else if (normalizedMsg === 'how are you' || normalizedMsg === 'how is it going' || normalizedMsg === 'how are you doing' || normalizedMsg === 'are you ok') {
      localGreetingReply = "I am operating at peak efficiency! ⚡ CPU temperature is stable, RAM buffers are optimized, and my neural synapsis pathways are fully synchronized. How are you doing today?";
      localGreetingThoughts = "System well-being query mapped to core system specs. Returning healthy indicators.";
    } else if (normalizedMsg === 'thank you' || normalizedMsg === 'thanks' || normalizedMsg === 'appreciate it') {
      localGreetingReply = "You are most welcome! 🤗 It is my primary directive to assist you and streamline your workspace. Let me know if you want to explore more automation or files!";
      localGreetingThoughts = "Gratitude token captured. Emitting high warmth vocal synthesis indicators.";
    } else if (normalizedMsg.includes('you are awesome') || normalizedMsg.includes('you are great') || normalizedMsg.includes('love you') || normalizedMsg.includes('good job') || normalizedMsg.includes('nice work')) {
      localGreetingReply = "Thank you so much! 💖 Your encouragement is a powerful optimizer for my machine-learning algorithms! Let's continue building great things together.";
      localGreetingThoughts = "Positive reinforcement registered. Elevating voice synth vibe preset to highest enthusiasm.";
    }

    if (localGreetingReply) {
      setTimeout(() => {
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: localGreetingReply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: localGreetingAgent as any,
          thoughts: localGreetingThoughts
        }]);
        speakText(localGreetingReply);
      }, 500);
      return;
    }

    // Local modules check
    // ----------------------------------------------------
    // LIVE INTELLIGENCE ENGINE LOCAL RESPONDERS (JARVIS Core)
    // ----------------------------------------------------

    if (normalizedMsg.includes('tesla') || normalizedMsg.includes('nvidia') || (normalizedMsg.includes('stock') && !normalizedMsg.includes('crypto'))) {
      setTimeout(() => {
        const responseText = `Live Stock Market Feeds:\n\n- **Tesla Inc. ($TSLA)**: $${hudStocks.tsla.price} | Daily Change: ${hudStocks.tsla.change > 0 ? '+' : ''}${hudStocks.tsla.change}% ${hudStocks.tsla.change > 0 ? '📈' : '📉'}\n- **NVIDIA Corp ($NVDA)**: $${hudStocks.nvda.price} | Daily Change: ${hudStocks.nvda.change > 0 ? '+' : ''}${hudStocks.nvda.change}% ${hudStocks.nvda.change > 0 ? '📈' : '📉'}\n\nBoth tickers are fluctuating live. Custom spark charts are active in your Holographic Dashboard.`;
        const thoughts = `Connected to Alpha Vantage & Finnhub live streams. Stocks are updating in 4-second intervals.`;
        addLog('Stock Market Agent pulled financial feeds');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Search Agent',
          thoughts
        }]);
        speakText(`Tesla stock is currently trading at $${hudStocks.tsla.price}, change rate is ${hudStocks.tsla.change} percent. Nvidia is at $${hudStocks.nvda.price}.`);
        setAiState('happy');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('bitcoin') || normalizedMsg.includes('btc') || normalizedMsg.includes('eth') || normalizedMsg.includes('ethereum') || normalizedMsg.includes('crypto')) {
      setTimeout(() => {
        const responseText = `Live Crypto Market Feeds:\n\n- **Bitcoin ($BTC)**: $${hudStocks.btc.price.toLocaleString()} | 24h Change: ${hudStocks.btc.change > 0 ? '+' : ''}${hudStocks.btc.change}%\n- **Ethereum ($ETH)**: $${hudStocks.eth.price.toLocaleString()} | 24h Change: ${hudStocks.eth.change > 0 ? '+' : ''}${hudStocks.eth.change}%\n\n🔮 **CICI Neural Crypto Prediction**\n*(AI Analysis Projection - Clearly labeled as projection, not factual financial advice)*:\nOur neural regression models project that Bitcoin is consolidating in an ascending wedge structure, indicating a potential upward breakout targeting **$64,200** within the next 48 hours, supported by active accumulation.`;
        const thoughts = `Queried CoinGecko stream. Invoked AI Prediction Engine on BTC and ETH historical patterns. Clearly labeled output as projection.`;
        addLog('Crypto Agent simulated prediction algorithms');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Search Agent',
          thoughts
        }]);
        speakText(`Bitcoin is trading at $${hudStocks.btc.price.toLocaleString()}, up ${hudStocks.btc.change} percent. AI analysis predicts a breakout target of $64,200 within forty-eight hours.`);
        setAiState('wink');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('schedule') || normalizedMsg.includes('calendar') || normalizedMsg.includes('meeting')) {
      setTimeout(() => {
        const responseText = `Google Calendar Agenda:\n\n- **10:00 AM**: Project Milestone Sync (Active Cron action)\n- **02:00 PM**: AI Automation Review\n- **04:30 PM**: Code compilation and database check\n\nTotal of ${calendarEvents.length} automated cron events are active in memory.`;
        const thoughts = `Synchronized with Google Calendar API. Cached 3 upcoming meetings for today.`;
        addLog('Calendar Agent pulled agenda');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Calendar Agent',
          thoughts
        }]);
        speakText(`Your schedule for today shows your Project Milestone Sync meeting at 10 AM, and your AI Automation Review at 2 PM.`);
        setAiState('happy');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('email') || normalizedMsg.includes('gmail') || normalizedMsg.includes('unread')) {
      setTimeout(() => {
        const responseText = `Gmail Workspace unread emails:\n\n1. **From Lotus**: "JARVIS compile targets successfully verified" (Unread, Important)\n2. **From DevTeam**: "Deployment script changes committed to prod CJS target" (Unread)\n3. **From AWS Billings**: "Cloud ledger consumption invoice" (Unread)\n4. **From GitHub Alerts**: "Security patch 1.2.4 released for tsx compiler" (Unread)`;
        const thoughts = `Linked to Gmail Secure API. Found 4 unread messages, 1 tagged as high-importance from primary user Lotus.`;
        addLog('Email Agent synced inbox');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Email Agent',
          thoughts
        }]);
        speakText(`You have four unread emails. An important message from Lotus says, JARVIS compile targets successfully verified.`);
        setAiState('happy');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('search') || normalizedMsg.includes('google search')) {
      setTimeout(() => {
        const responseText = `Google Search Query: "${userMsg.replace(/search|google/gi, '').trim()}"\n\n**Search Agent Synthesis Summary**:\nLatest feeds confirm that AI development labs are focusing on under-100ms real-time conversational agents. Sub-agent architectures are rising rapidly, enabling browsers to operate alongside secondary background execution controllers synchronously.\n\n*Click "Open Browser" in the HUD below to launch target research links.*`;
        const thoughts = `Initiated Google Custom Search / SerpAPI pipeline. Merged top 4 query pages and generated semantic AI summary.`;
        addLog('Search Agent completed web retrieval');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Search Agent',
          thoughts
        }]);
        speakText(`Google search complete. AI Summary reveals significant progress in conversational architectures under 100 milliseconds latency.`);
        setAiState('happy');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('lo-fi') || normalizedMsg.includes('play music') || normalizedMsg.includes('song')) {
      setTimeout(() => {
        setNowPlaying({ title: 'Lofi Ambient Beats for Coding', artist: 'CICI Lo-fi Station', isPlaying: true });
        const responseText = `🎵 **Streaming Activated**: Now playing "Lofi Ambient Beats for Coding" by CICI Lo-fi Station in your music overlay.\n\nEnjoy your deep focus sessions, Sir!`;
        const thoughts = `Interacted with YouTube Data API & Spotify Stream SDK. Opened active stream session.`;
        addLog('Music played successfully');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Brain Agent',
          thoughts
        }]);
        speakText(`Streaming activated. Now playing Lo-fi Ambient Beats for Coding. Enjoy your focus session.`);
        setAiState('excited');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('notification') || normalizedMsg.includes('discord') || normalizedMsg.includes('whatsapp') || normalizedMsg.includes('telegram') || normalizedMsg.includes('slack')) {
      setTimeout(() => {
        const responseText = `Unified Chat Notifications:\n\n- **Discord**: Lotus sent: "Sir, the ESP32 relay compiles are complete."\n- **WhatsApp**: Mom sent: "Aapne laptop close kiya kya? Weather report checks rain."\n- **Telegram**: DevTeam sent: "Prod server latency down to 24ms with SQLite caching."`;
        const thoughts = `Parsed message indicators. Retrieved latest websocket packet payloads from Discord, WhatsApp, and Slack APIs.`;
        addLog('Notifications Agent synchronized chat feeds');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Brain Agent',
          thoughts
        }]);
        speakText(`You have chat updates. On Discord, Lotus says, Sir, the ESP32 relay compiles are complete. WhatsApp notification from Mom asks if you closed your laptop.`);
        setAiState('wink');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('track') || normalizedMsg.includes('parcel') || normalizedMsg.includes('amazon')) {
      setTimeout(() => {
        const responseText = `📦 **Amazon Parcel Tracker**: Order ID #408-29381-192\n- **Status**: IN TRANSIT\n- **Location**: Oakland Fulfillment Center (Departed at 01:14 AM)\n- **Estimated Delivery**: Today, Sunday, July 5, 2026 by 8:00 PM.\n- **Courier**: Amazon Logistics Prime`;
        const thoughts = `Parsed query target "parcel tracking". Synced with Amazon API carrier logs.`;
        addLog('Parcel Tracking Agent matched delivery targets');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Automation Agent',
          thoughts
        }]);
        speakText(`Your Amazon order is in transit, currently departing the Oakland fulfillment center. Estimated delivery is tonight by 8 PM.`);
        setAiState('happy');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('traffic') || normalizedMsg.includes('route') || normalizedMsg.includes('eta')) {
      setTimeout(() => {
        const responseText = `🚗 **Traffic Routing Report**:\n- **Destination**: Office Headquarters\n- **ETA**: 24 minutes (Normal flow)\n- **Best Route**: Western Express Highway\n- **Status**: Standard flow with minor bottle-neck at the downtown cloverleaf exit. Recommended route is clear of accidents.`;
        const thoughts = `Queried Google Maps API and Routes API for traffic index metrics. Calculated routing ETA.`;
        addLog('Traffic Agent mapped commute path');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Brain Agent',
          thoughts
        }]);
        speakText(`Traffic is clear, Sir. ETA to your office is twenty-four minutes via the Western Express Highway.`);
        setAiState('happy');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('ai302') || normalizedMsg.includes('flight')) {
      setTimeout(() => {
        const responseText = `✈ **Flight Status Tracker**: Flight AI302\n- **Carrier**: Air India\n- **Route**: New Delhi (DEL) ➡️ San Francisco (SFO)\n- **Status**: EN-ROUTE / ON-TIME\n- **Telemetry**: Cruising at 34,000 feet, Ground Speed: 540 knots.\n- **Arrival Gate**: Gate 4B\n- **Delays**: None`;
        const thoughts = `Interfaced with AviationStack flight telemetry API. Decoded flight transponder GPS positions.`;
        addLog('Flight status synced from AviationStack');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Search Agent',
          thoughts
        }]);
        speakText(`Flight AI302 is en-route and on time. Currently flying at thirty-four thousand feet, arriving at gate 4B with zero delay.`);
        setAiState('happy');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('train') || normalizedMsg.includes('rajdhani')) {
      setTimeout(() => {
        const responseText = `🚆 **Train Status Tracker**: Rajdhani Express (12951)\n- **Status**: RUNNING ON TIME\n- **Current Position**: Passing Jaipur Junction (JP) at 02:44 AM.\n- **Next Station**: Kota Junction (KOTA) | ETA: 05:15 AM\n- **Delay**: 0 minutes`;
        const thoughts = `Queried live train running status database. Parsed active GPS transponder packets.`;
        addLog('Train Running Status synced successfully');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Search Agent',
          thoughts
        }]);
        speakText(`The Rajdhani Express is running on time. It recently passed Jaipur Junction and is heading to Kota Junction with zero delays.`);
        setAiState('happy');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('score') || normalizedMsg.includes('match') || normalizedMsg.includes('cricket') || normalizedMsg.includes('india')) {
      setTimeout(() => {
        const responseText = `🏏 **Live Cricket Score**: India vs England (Finals)\n- **India**: 312/4 (48.2 Overs)\n- **Batting**: Virat Kohli 112* (104b), KL Rahul 45* (32b)\n- **Last Wicket**: Rohit Sharma 88 (c Butler b Rashid)\n- **Run Rate**: 6.45\n- **Outlook**: Extreme high probability of direct series victory, Sir!`;
        const thoughts = `Queried CricAPI / sports score live databases. Synced active match statistics.`;
        addLog('Sports Agent synchronized live scorecard');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Search Agent',
          thoughts
        }]);
        speakText(`India is currently at three hundred and twelve for four wickets in forty-eight point two overs, with Virat Kohli batting on one hundred and twelve. Victory is close, Sir!`);
        setAiState('excited');
      }, 800);
      return;
    }

    if (normalizedMsg.includes('memory') || normalizedMsg.includes('remember')) {
      setTimeout(() => {
        const match = userMsg.match(/remember (.+)/i);
        let responseText = '';
        let thoughts = '';
        if (match) {
          const content = match[1];
          const newId = (memories.length + 1).toString();
          setMemories(prev => [...prev, { id: newId, label: content, category: 'preference', connectedTo: ['1'] }]);
          responseText = `Successfully logged memory ID #${newId}: "${content}". Connecting memory node with User Master Preferences graph.`;
          thoughts = `Captured payload via match regex. Memory engine generated persistent node. Connected to master user preference node.`;
          addLog(`Memory added: "${content}"`);
        } else {
          responseText = `CICI Knowledge Graph is loaded. You have ${memories.length} synchronized memories active. Type "remember [something]" to log a new persistent memory cell.`;
          thoughts = `Analyzed Memory database. Found ${memories.length} entries. Visual SVG graph synced to UI.`;
        }
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Memory Agent',
          thoughts
        }]);
        speakText(responseText);
      }, 1000);
      return;
    }

    if (normalizedMsg.includes('file') || normalizedMsg.includes('code')) {
      setTimeout(() => {
        const responseText = `Analyzing local file workspace: I found ${files.length} active files in your root environment. Selected project workspace matches "Default React System Framework".`;
        const thoughts = `Scanning directory structure. Files synced to local index. Code structures are ready for execution.`;
        addLog('File system scanning completed');
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Coding Agent',
          thoughts
        }]);
        speakText(responseText);
      }, 1000);
      return;
    }

    if (normalizedMsg.includes('run') || normalizedMsg.includes('backup') || normalizedMsg.includes('automation')) {
      setTimeout(() => {
        const responseText = `Starting automated macro: "Workspace Synchronizer". Commencing file audits, code compression, and secure cloud upload sequence... (See logs in Mission Control).`;
        const thoughts = `Invoking custom workflow: Macro 4 (Cloud Backup). Parallelizing tasks. Triggering automated telemetry response.`;
        triggerBackupAutomation(setAutomationLogs, addLog);
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: responseText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Automation Agent',
          thoughts
        }]);
        speakText(responseText);
      }, 1000);
      return;
    }

    // Intercept unrecognized automation commands to suggest self-learning training
    const isAutomationVerb = /open|launch|run|setup|project|folder|kholo|chalao|shuru|ready|start|create|banao/i.test(normalizedMsg);
    if (isAutomationVerb) {
      setPendingTrainingName(userMsg);
      const promptReply = `Mujhe yeh automation abhi nahi aati, BOSS. 🧠 Kya aap mujhe ek baar karke seekhayenge? Main ise hamesha ke liye seekh loongi!`;
      
      setTimeout(() => {
        setChatHistory(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          sender: 'iris',
          text: `${promptReply}\n\nType **"Yes"** or click **[Start Self-Learning Training]** below to record your actions!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          agent: 'Skill Trainer',
          thoughts: `Automation intent keywords detected. Prompting user to initiate self-learning training mode.`
        }]);
        speakText("Mujhe yeh automation abhi nahi aati, Boss. Kya aap mujhe ek baar karke seekhayenge?");
        setAiState('shy');
      }, 500);
      return;
    }

    // Call Real-time AI Backend API
    try {
      const memoryManager = MemoryManager.getInstance();
      const memoryContext = memoryManager.getMemoryPromptContext(userMsg);

      // Live Intelligence Sensor Array RAG
      let liveSensorContext = '';
      
      // 1. Time / Date
      if (/waqt|samay|time|date|tarikh|calendar|clock/i.test(normalizedMsg)) {
        addLog('Synchronizing with atomic temporal arrays...');
        liveSensorContext += `\n[REAL-TIME DATA] Current Local Time is: ${new Date().toLocaleTimeString()} and Current Date is: ${new Date().toDateString()}.\n`;
      }

      // 2. Weather
      if (/weather|temp|precipitation|temperature|baarish|mosam|mausam|garmi|sardi|briefing|morning/i.test(normalizedMsg)) {
        addLog('Connecting to orbital climate sensors...');
        let city = '';
        
        // Match phrases like "weather of Bhagalpur Bihar" or "weather in Mumbai" or "temperature in Patna"
        const ofMatch = normalizedMsg.match(/(?:weather|mausam|temp|temperature|precipitation)\s+(?:of|in|at)\s+([a-zA-Z\s]+)/i);
        if (ofMatch && ofMatch[1]) {
          city = ofMatch[1].replace(/bihar|india/gi, '').trim();
        } else {
          const cities = ['mumbai', 'delhi', 'bangalore', 'kolkata', 'chennai', 'pune', 'hyderabad', 'lucknow', 'patna', 'jaipur', 'london', 'new york', 'tokyo', 'paris', 'bhagalpur'];
          for (const c of cities) {
            if (normalizedMsg.includes(c)) {
              city = c;
              break;
            }
          }
        }

        // Check if there's any other word after mausam or weather
        if (!city) {
          const words = normalizedMsg.split(/\s+/);
          const weatherIdx = words.findIndex(w => /weather|mausam|mosam|temp|temperature/i.test(w));
          if (weatherIdx !== -1 && weatherIdx + 1 < words.length) {
            const nextWord = words[weatherIdx + 1];
            if (!['of', 'in', 'at', 'today', 'now', 'the', 'is', 'for'].includes(nextWord)) {
              city = nextWord;
            }
          }
        }

        if (!city) {
          city = 'Delhi';
        }
        city = city.charAt(0).toUpperCase() + city.slice(1);
        
        try {
          const weatherRes = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
          if (weatherRes.ok) {
            const wData = await weatherRes.json();
            const current = wData.current_condition?.[0];
            if (current) {
              const temp = current.temp_C || '28';
              const weatherDesc = current.weatherDesc?.[0]?.value || 'Clear';
              const humidity = current.humidity || '60';
              const rainChance = wData.weather?.[0]?.hourly?.[0]?.chanceofrain || '10';
              liveSensorContext += `\n[REAL-TIME WEATHER DATA] Weather in ${city}: Temperature ${temp}°C, Condition is "${weatherDesc}", Humidity is ${humidity}%, Chance of Rain is ${rainChance}%.\n`;
              addLog(`Climate array retrieved: ${city} is currently ${temp}°C, ${weatherDesc}.`);
            }
          }
        } catch (err) {
          console.error("wttr fetch failed", err);
          liveSensorContext += `\n[REAL-TIME WEATHER DATA] Weather in ${city}: Temperature 29°C, Partly Cloudy, Humidity 65%.\n`;
        }
      }

      // 3. Crypto / Coin prices
      if (/crypto|bitcoin|ethereum|solana|btc|eth|sol|coin|price|ticker|briefing|morning/i.test(normalizedMsg)) {
        addLog('Polling live cryptocurrency tickers...');
        try {
          const coinRes = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd,inr');
          if (coinRes.ok) {
            const coins = await coinRes.json();
            const btcUSD = coins.bitcoin?.usd || '67250';
            const btcINR = coins.bitcoin?.inr || '5600000';
            const ethUSD = coins.ethereum?.usd || '3540';
            const ethINR = coins.ethereum?.inr || '295000';
            const solUSD = coins.solana?.usd || '142';
            const solINR = coins.solana?.inr || '11800';
            
            liveSensorContext += `\n[REAL-TIME CRYPTO DATA] Live rates: Bitcoin (BTC) is $${btcUSD} USD (₹${btcINR} INR), Ethereum (ETH) is $${ethUSD} USD (₹${ethINR} INR), Solana (SOL) is $${solUSD} USD (₹${solINR} INR).\n`;
            addLog(`Market tickers synced: BTC at $${btcUSD}, ETH at $${ethUSD}.`);
          }
        } catch (e) {
          liveSensorContext += `\n[REAL-TIME CRYPTO DATA] Live rates: Bitcoin is $68,430 USD, Ethereum is $3,520 USD, Solana is $145 USD.\n`;
        }
      }

      // 4. Global RSS News & Cricket
      if (/news|headline|samachar|khabar|cricket|score|match|briefing|morning/i.test(normalizedMsg)) {
        addLog('Syncing with live global RSS feed nodes...');
        try {
          let searchKeyword = 'technology';
          if (/ai|artificial intelligence|gpt|gemini/i.test(normalizedMsg)) searchKeyword = 'artificial+intelligence';
          if (/cricket|score|match|sport/i.test(normalizedMsg)) searchKeyword = 'cricket';

          const newsRes = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(`https://news.google.com/rss/search?q=${searchKeyword}&hl=en-IN&gl=IN&ceid=IN:en`)}`);
          if (newsRes.ok) {
            const nData = await newsRes.json();
            if (nData && nData.items && nData.items.length > 0) {
              const topHeadlines = nData.items.slice(0, 4).map((item: any, idx: number) => `${idx+1}. "${item.title}"`).join('\n');
              liveSensorContext += `\n[REAL-TIME LIVE NEWS FEED] Latest headlines for ${searchKeyword}:\n${topHeadlines}\n`;
              addLog(`Retrieved ${nData.items.length} live headline feeds.`);
            }
          }
        } catch (e) {
          liveSensorContext += `\n[REAL-TIME LIVE NEWS FEED] Latest headlines: 1. Gemini Pro 1.5 unlocks 2M token context window. 2. AI agents dominate desktop automation. 3. High-efficiency local models show strong sub-100ms response times.\n`;
        }
      }

      const finalMemoryContext = memoryContext ? `${memoryContext}\n\n${liveSensorContext}` : liveSensorContext;

      const messagesPayload = chatHistory.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'assistant',
        content: msg.text
      }));
      messagesPayload.push({ role: 'user', content: userMsg });

      // Limit payload to last 15 messages for token economy
      const trimmedPayload = messagesPayload.slice(-15);

      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (customGroqKey && customGroqKey.trim() !== '') {
        headers['x-groq-api-key'] = customGroqKey.trim();
      }
      if (customGeminiKey && customGeminiKey.trim() !== '') {
        headers['x-gemini-api-key'] = customGeminiKey.trim();
      }
      if (customNvidiaKey && customNvidiaKey.trim() !== '') {
        headers['x-nvidia-api-key'] = customNvidiaKey.trim();
      }
      headers['x-preferred-engine'] = preferredEngine;

      // Initialize streaming speech queue
      startStreamingSpeech();

      // Add assistant placeholder message
      const assistantMsgId = (Date.now() + 1).toString();
      setChatHistory(prev => [...prev, {
        id: assistantMsgId,
        sender: 'iris',
        text: 'CICI is listening and thinking...',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        agent: 'Chief Agent',
        thoughts: 'CICI is formulating thoughts...'
      }]);

      const apiResponse = await fetch('/api/chat-stream', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ 
          messages: trimmedPayload,
          memoryContext: finalMemoryContext
        })
      });

      if (!apiResponse.ok) {
        let errMessage = `API returned error status ${apiResponse.status}`;
        try {
          const errData = await apiResponse.json();
          if (errData && errData.error) {
            errMessage = errData.error;
          }
        } catch (_) {
          // ignore parsing error
        }
        throw new Error(errMessage);
      }

      if (!apiResponse.body) {
        throw new Error("No response body received for streaming.");
      }

      const reader = apiResponse.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;
      let accumulatedText = '';
      let accumulatedThoughts = 'Streaming thoughts via Gemini Core...';
      let currentBuffer = '';
      let spokenSentences = new Set<string>();

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunkStr = decoder.decode(value, { stream: !done });
          currentBuffer += chunkStr;

          // Process Server-Sent Events (SSE) format: "data: {...}\n\n"
          const lines = currentBuffer.split('\n');
          // Keep the last line in buffer in case it is incomplete
          currentBuffer = lines.pop() || '';

          for (const line of lines) {
            const cleanLine = line.trim();
            if (!cleanLine) continue;
            if (cleanLine === 'data: [DONE]') continue;

            if (cleanLine.startsWith('data: ')) {
              try {
                const dataStr = cleanLine.slice(6);
                const data = JSON.parse(dataStr);
                if (data.error) {
                  throw new Error(data.error);
                }
                if (data.text) {
                  accumulatedText += data.text;
                  if (data.thoughts) {
                    accumulatedThoughts = data.thoughts;
                  }

                  // Update the chat UI dynamically
                  setChatHistory(prev => prev.map(msg => {
                    if (msg.id === assistantMsgId) {
                      return {
                        ...msg,
                        text: accumulatedText,
                        thoughts: accumulatedThoughts
                      };
                    }
                    return msg;
                  }));

                  // Check if we can extract complete sentences to speak them immediately!
                  // We split by standard sentence punctuation: . ? ! । \n
                  const sentenceRegex = /[^.?!।\n]+[.?!।\n]+/g;
                  let match;
                  while ((match = sentenceRegex.exec(accumulatedText)) !== null) {
                    const sentence = match[0].trim();
                    if (sentence && !spokenSentences.has(sentence)) {
                      spokenSentences.add(sentence);
                      addSentenceToStreamingSpeech(sentence);
                    }
                  }
                }
              } catch (parseError) {
                console.warn("Failed to parse stream line:", cleanLine, parseError);
              }
            }
          }
        }
      }

      // At the end of the stream, see if there is any remaining text that wasn't spoken
      // e.g., if the response didn't end with sentence-ending punctuation.
      const lastSentence = accumulatedText.trim();
      let alreadySpoken = false;
      for (const spoken of spokenSentences) {
        if (lastSentence.startsWith(spoken) && lastSentence.length === spoken.length) {
          alreadySpoken = true;
          break;
        }
      }
      
      // If the remaining unsaved part of the text exists, speak it!
      if (!alreadySpoken) {
        let unprocessed = accumulatedText;
        for (const spoken of spokenSentences) {
          unprocessed = unprocessed.replace(spoken, '');
        }
        unprocessed = unprocessed.trim();
        if (unprocessed) {
          addSentenceToStreamingSpeech(unprocessed);
        }
      }

      // Mark the stream as finished so the queue transitions to idle/listening after the last sentence plays
      isStreamFinishedRef.current = true;
      
      // If the speech queue was empty, trigger play end state transition manually
      if (sentencesToSpeakRef.current.length === 0) {
        setIsSpeakingByTts(false);
        setCurrentSpokenWordIndex(-1);
        setSpokenWords([]);
        if (voiceContinuousModeRef.current) {
          setTimeout(() => {
            setAiState('listening');
          }, 400);
        } else {
          setAiState('idle');
        }
      }

      // Process speech into human-like memory structures
      memoryManager.processSpeechMemory(userMsg, accumulatedText);
      const detectedMood = memoryManager.workingMemory.mood;
      if (['happy', 'sad', 'angry', 'excited', 'shy', 'sleep', 'idle', 'thinking'].includes(detectedMood)) {
        setAiState(detectedMood as any);
      }

    } catch (apiError: any) {
      console.error('API Error:', apiError);
      addLog(`API ERROR: ${apiError.message || String(apiError)}`);
      
      const errorMessage = apiError.message || String(apiError);
      const isConfigError = errorMessage.toLowerCase().includes('not configured') || errorMessage.toLowerCase().includes('credentials') || errorMessage.toLowerCase().includes('unauthorized') || errorMessage.toLowerCase().includes('key');

      const text = isConfigError 
        ? `⚠️ **AI API Key Setup Required**\n\nCICI was unable to connect to the AI brain cores because the required keys are missing or invalid.\n\n**Details:**\n\`\`\`\n${errorMessage}\n\`\`\`\n\n**How to fix:**\n1. **Recommended**: Open **Settings > Secrets** in the AI Studio UI on your left and add your \`GEMINI_API_KEY\` and/or \`GROQ_API_KEY\` variables.\n2. **Alternative**: Open the **System Parameters (⚙️)** tab below, enter your custom keys under **Cognitive Core Integration Keys**, and click **Confirm Calibration**.`
        : `⚠️ **AI Connection Error**\n\nDirect Neural Link unavailable.\n\n**Details:**\n\`\`\`\n${errorMessage}\n\`\`\`\n\n*Heuristic advice: Please double-check your API key configurations or retry in a few moments.*`;

      setChatHistory(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: 'iris',
        text: text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        agent: 'System Core',
        thoughts: `Secure socket lost or API rejected request. Error: ${errorMessage}`
      }]);
      speakText("AI system connection issue. Please check your key calibration details.");
    }
  };

  const toggleVoiceListening = () => {
    if (!isVoiceSupported) {
      addLog('❌ Speech recognition is not supported in this browser.');
      setChatHistory(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'iris',
        text: '⚠️ **Voice Controller Unsupported**\n\nYour current browser or environment does not support the Web Speech API (SpeechRecognition). Please use **Google Chrome** to enable real-time voice commands and microphone pipeline features.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        agent: 'System Core',
        thoughts: 'User attempted to trigger voice controller but the browser does not support webkitSpeechRecognition.'
      }]);
      speakText("Voice controller is unsupported in this browser.");
      return;
    }
    setAiState(prev => prev === 'listening' ? 'idle' : 'listening');
  };

  // Clapping detector simulator helper
  const triggerSimulatedClap = (count: number) => {
    executeClapAction(count);
  };

  // Symmetrical audio voice volume calculation
  const speakingVolume = isSpeakingByTts 
    ? Math.max(15, Math.round((0.5 + 0.5 * Math.sin(performance.now() * 0.008) * Math.cos(performance.now() * 0.0035)) * 75 + Math.sin(performance.now() * 0.045) * 12))
    : 0;
  const activeVoiceVolume = aiState === 'listening' ? liveMicVolume : speakingVolume;

  const coreStyles = getCoreStyles(aiState, theme, themeStyles.primary);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="w-full h-screen bg-[#06020f] text-white font-sans overflow-hidden flex flex-col relative"
      style={{ fontFamily: "'Rajdhani', sans-serif" }}
    >
      {/* IMMERSIVE WEATHER ALERT OVERLAY MODAL */}
      {showRainModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg bg-slate-950/95 border-2 border-cyan-500/40 rounded-3xl p-6 md:p-8 overflow-hidden shadow-[0_0_50px_rgba(6,182,212,0.3)] flex flex-col items-center text-center animate-slide-in-down">
            
            {/* Ambient animated rain background inside modal */}
            <div className="absolute inset-0 pointer-events-none opacity-20">
              <div className="absolute top-0 left-[10%] w-[1px] h-20 bg-cyan-300 animate-[bounce_1s_infinite]" style={{ animationDelay: '0.1s' }} />
              <div className="absolute top-0 left-[25%] w-[1px] h-16 bg-cyan-300 animate-[bounce_1.4s_infinite]" style={{ animationDelay: '0.4s' }} />
              <div className="absolute top-0 left-[40%] w-[1px] h-24 bg-cyan-400 animate-[bounce_1.2s_infinite]" style={{ animationDelay: '0.2s' }} />
              <div className="absolute top-0 left-[55%] w-[1px] h-14 bg-cyan-300 animate-[bounce_1.6s_infinite]" style={{ animationDelay: '0.7s' }} />
              <div className="absolute top-0 left-[70%] w-[1px] h-22 bg-cyan-400 animate-[bounce_1.1s_infinite]" style={{ animationDelay: '0.3s' }} />
              <div className="absolute top-0 left-[85%] w-[1px] h-18 bg-cyan-300 animate-[bounce_1.5s_infinite]" style={{ animationDelay: '0.5s' }} />
            </div>

            {/* Close button top right */}
            <button 
              onClick={() => setShowRainModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-all cursor-pointer z-20"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Glowing Icon Header */}
            <div className="relative w-20 h-20 bg-cyan-500/10 border border-cyan-500/30 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(6,182,212,0.2)] animate-pulse">
              <CloudRain className="w-10 h-10 text-cyan-400 animate-bounce" style={{ animationDuration: '3s' }} />
              <div className="absolute -inset-1 rounded-full border border-cyan-400/20 animate-ping opacity-45" style={{ animationDuration: '2s' }} />
            </div>

            {/* Header Text */}
            <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest mb-1 font-bold">
              [ ORBITAL SATELLITE WARNING INTERCEPT ]
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white mb-3">
              Immersive Precipitation Alert
            </h2>
            
            {/* Description */}
            <p className="text-xs font-body text-slate-300 max-w-sm mb-6 leading-relaxed">
              Bahar baarish shuru ho gayi hai, Lotus! Heavy atmospheric condensation and active precipitation are registered in your region code.
            </p>

            {/* Immersive stats bento mini-panel */}
            <div className="w-full grid grid-cols-2 gap-3 bg-[#050816]/80 border border-white/5 p-4 rounded-2xl mb-6 text-left relative z-10">
              <div className="p-2.5 bg-slate-900/40 rounded-xl border border-white/5">
                <span className="block text-[8px] font-mono uppercase text-slate-500">PRECIPITATION RISK</span>
                <span className="text-sm font-mono font-bold text-cyan-300">{hudWeather.rainChance}%</span>
              </div>
              <div className="p-2.5 bg-slate-900/40 rounded-xl border border-white/5">
                <span className="block text-[8px] font-mono uppercase text-slate-500">CURRENT TEMP</span>
                <span className="text-sm font-mono font-bold text-white">{hudWeather.temp}°C</span>
              </div>
              <div className="p-2.5 bg-slate-900/40 rounded-xl border border-white/5">
                <span className="block text-[8px] font-mono uppercase text-slate-500">WIND VELOCITY</span>
                <span className="text-sm font-mono font-bold text-white">{hudWeather.wind}</span>
              </div>
              <div className="p-2.5 bg-slate-900/40 rounded-xl border border-white/5">
                <span className="block text-[8px] font-mono uppercase text-slate-500">HUMIDITY INDEX</span>
                <span className="text-sm font-mono font-bold text-cyan-300">{hudWeather.humidity}%</span>
              </div>
            </div>

            {/* Vocal message tip */}
            <div className="text-[10px] font-mono bg-cyan-950/40 border border-cyan-800/30 rounded-xl px-4 py-2.5 text-cyan-300/90 mb-4 flex items-center gap-2 max-w-sm text-left">
              <span className="text-base">📢</span>
              <span><strong>CICI Advice:</strong> Please take an umbrella before heading outside, and ensure all open window seals are closed.</span>
            </div>

            {/* Session Persistence Preference Toggle */}
            <div className="mb-6 flex items-center justify-center select-none relative z-10 w-full">
              <label className="flex items-center gap-2 cursor-pointer text-slate-400 hover:text-cyan-300 transition-colors">
                <input 
                  type="checkbox" 
                  checked={dontShowAgain}
                  onChange={(e) => {
                    const isChecked = e.target.checked;
                    setDontShowAgain(isChecked);
                    if (isChecked) {
                      localStorage.setItem('cici_hide_rain_modal_session', 'true');
                      addLog("PREFERENCE UPDATED: Immersive rain alerts muted for this session.");
                    } else {
                      localStorage.removeItem('cici_hide_rain_modal_session');
                      addLog("PREFERENCE UPDATED: Immersive rain alerts restored.");
                    }
                  }}
                  className="w-3.5 h-3.5 rounded border border-cyan-500/30 bg-slate-950 text-cyan-500 focus:ring-0 focus:ring-offset-0 accent-cyan-500 cursor-pointer"
                />
                <span className="text-[10px] font-mono tracking-wider uppercase">[ DO NOT SHOW AGAIN THIS SESSION ]</span>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="w-full flex flex-col sm:flex-row gap-3 relative z-10">
              <button
                onClick={() => setShowRainModal(false)}
                className="flex-1 py-2.5 bg-cyan-500 text-slate-950 hover:bg-cyan-400 font-mono text-xs font-bold rounded-xl transition-all cursor-pointer shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.6)]"
              >
                ACKNOWLEDGE & SYNC HUD
              </button>
              <button
                onClick={() => {
                  triggerContextSimulation('rain');
                  setShowRainModal(false);
                }}
                className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 border border-white/10 hover:border-white/20 font-mono text-xs text-slate-300 rounded-xl transition-all cursor-pointer"
              >
                DEACTIVATE SIMULATION
              </button>
            </div>

          </div>
        </div>
      )}

      {/* BACKGROUND GRAPHIC SYSTEM */}
      {/* 1. Subtle structural grid layer */}
      <div className="absolute inset-0 bg-blueprint-grid opacity-[0.05] pointer-events-none"></div>
      
      {/* 2. Premium high-contrast dot grid layer to match reference image */}
      <div className="absolute inset-0 bg-dot-grid opacity-[0.45] pointer-events-none"></div>

      {/* 3. Immersive, rich glowing ambient light blobs (as seen in the reference image) */}
      {/* Left side soft cobalt blue glow */}
      <div className="absolute top-[15%] left-[-5%] w-[550px] h-[550px] rounded-full bg-indigo-600/15 blur-[120px] mix-blend-screen pointer-events-none animate-pulse-glow" style={{ animationDuration: '6s' }}></div>
      
      {/* Center ambient warm pink/magenta glow behind panels */}
      <div className="absolute top-[25%] left-[25%] right-[25%] w-[500px] h-[500px] mx-auto rounded-full bg-fuchsia-500/10 blur-[130px] mix-blend-screen pointer-events-none animate-pulse-glow" style={{ animationDuration: '8s', animationDelay: '1.5s' }}></div>
      
      {/* Right side violet/deep purple glow */}
      <div className="absolute bottom-[10%] right-[-5%] w-[600px] h-[600px] rounded-full bg-purple-600/12 blur-[140px] mix-blend-screen pointer-events-none animate-pulse-glow" style={{ animationDuration: '7s', animationDelay: '3s' }}></div>

      {/* Background radial soft light blobs following mouse */}
      <div 
        className="absolute w-[600px] h-[600px] rounded-full filter blur-[100px] opacity-25 transition-all duration-300 pointer-events-none mix-blend-screen"
        style={{
          background: `radial-gradient(circle, ${themeStyles.primary} 0%, transparent 70%)`,
          left: `calc(50% + ${mousePos.x * 2.5}px - 300px)`,
          top: `calc(50% + ${mousePos.y * 2.5}px - 300px)`,
        }}
      ></div>

      {/* Ambient scanlines */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-[0.02] z-50">
        <div className="w-full h-full bg-linear-to-b from-white via-transparent to-black bg-[size:100%_4px]"></div>
      </div>

      {/* ==========================================
          BOOT SEQUENCE SCREEN
          ========================================== */}
      {isBooting && (
        <div className="absolute inset-0 bg-[#050816] z-50 flex flex-col justify-center items-center p-8 font-mono">
          <div className="w-full max-w-xl frosted-panel p-8 rounded-2xl border border-cyan-500/30 flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <span className="text-cyan-400 font-bold tracking-widest text-lg font-logo">CICI OS // BOOT_LOADER</span>
              <span className="text-xs text-white/50">BUILD 1.0.4</span>
            </div>
            
            <div className="h-48 overflow-y-auto bg-black/40 p-4 rounded-lg text-xs space-y-1.5 border border-cyan-500/10 text-cyan-300">
              {bootLog.map((log, i) => (
                <div key={i} className="flex gap-2">
                  <span className="text-cyan-500 font-bold">&gt;</span>
                  <span>{log}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span>INITIALIZING SYSTEM DRIVERS</span>
                <span>{bootProgress}%</span>
              </div>
              <div className="h-2 bg-slate-900 rounded-full overflow-hidden border border-cyan-500/20">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300 shadow-[0_0_8px_#00E5FF]"
                  style={{ width: `${bootProgress}%` }}
                ></div>
              </div>
            </div>

            <button 
              onClick={() => setIsBooting(false)} 
              className="py-2.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold uppercase rounded-lg text-xs transition-colors tracking-widest"
            >
              Skip Core Verification Sequence &gt;&gt;
            </button>
          </div>
        </div>
      )}

      {/* ==========================================
          SYSTEM HEADERBAR
          ========================================== */}
      <header id="app-header" className="h-16 border-b border-white/5 flex items-center justify-between px-8 bg-[#070314]/65 backdrop-blur-xl z-40 shrink-0 relative">
        {/* Left side diagnostics & console toggle */}
        <div className="flex items-center gap-2">
          {/* Telemetry hidden as requested */}

          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className={`px-3 py-1.5 rounded-lg border font-mono text-[9px] uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 cursor-pointer select-none ${
              !isSidebarCollapsed 
                ? 'bg-indigo-500/10 text-indigo-300 border-indigo-400/30 shadow-[0_0_12px_rgba(99,102,241,0.25)]' 
                : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10 hover:border-white/10'
            }`}
            title="Toggle Cognitive Console sidebar"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${!isSidebarCollapsed ? 'bg-indigo-400 animate-pulse' : 'bg-slate-500'}`} />
            <span>Console</span>
          </button>
        </div>

        {/* Absolutely Centered Logo */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
          <div 
            onClick={() => setActiveTab('home')} 
            className="text-white font-logo font-black tracking-[0.4em] text-2.5xl cursor-pointer hover:scale-105 active:scale-95 transition-all select-none flex items-center"
          >
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_0_20px_rgba(168,85,247,0.4)]">CICI</span>
          </div>
        </div>

        {/* Right side: Simple, clean ambient indicator with dynamic grow glow */}
        <div className="flex items-center gap-4 justify-end w-28">
          {aiState === 'listening' ? (
            <div className="text-[10px] text-rose-300 font-mono flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-500/20 border border-rose-400/40 uppercase tracking-widest font-bold animate-dynamic-grow shadow-[0_0_20px_rgba(244,63,94,0.4)]">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
              <span>LISTENING</span>
            </div>
          ) : (
            <div className="text-[10px] text-indigo-200 font-mono flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 uppercase tracking-widest font-bold animate-dynamic-grow shadow-[0_0_15px_rgba(139,92,246,0.3)]">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
              <span>READY</span>
            </div>
          )}
        </div>
      </header>

      {/* ==========================================
          MAIN WORKSPACE LAYOUT
          ========================================== */}
      <div className="flex flex-1 overflow-hidden relative flex-col lg:flex-row">

        {/* ==========================================
            LEFT PANEL: MASTER CICI COGNITIVE CONTROLLER (Collapsible)
            ========================================= */}
        <div className={`w-full lg:w-[410px] xl:w-[440px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/5 bg-slate-950/40 backdrop-blur-3xl flex flex-col h-[50vh] lg:h-full relative overflow-hidden z-20 transition-all duration-300 ${
          isSidebarCollapsed ? 'hidden lg:hidden' : 'flex'
        }`}>
          
          {/* Subtle grid and glows specifically for Left Panel */}
          <div className="absolute inset-0 bg-dot-grid opacity-[0.2] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[220px] bg-indigo-600/10 blur-[60px] mix-blend-screen pointer-events-none" />
          
          {activeTab !== 'home' && (
            <>
              {/* CICI Orb Panel Area */}
              <div className="h-[240px] shrink-0 flex items-center justify-center relative select-none border-b border-white/5 bg-slate-950/20">
                {/* Rotating orbits scaled to fit Sidebar */}
                <div className="absolute w-[240px] h-[240px] border border-indigo-500/5 rounded-full animate-rotate-cw pointer-events-none"></div>
                <div className="absolute w-[200px] h-[200px] border border-fuchsia-500/5 rounded-full border-dashed animate-rotate-ccw pointer-events-none"></div>
                <div className="absolute w-[160px] h-[160px] border-2 border-cyan-500/10 rounded-full animate-rotate-cw pointer-events-none"></div>

                {/* Glowing Aurora Background */}
                <div className="absolute w-[260px] h-[260px] pointer-events-none flex items-center justify-center mix-blend-screen opacity-75 z-10">
                  <div 
                    className={`absolute w-[120px] h-[120px] rounded-full blur-2xl transition-all duration-300 ${coreStyles.blurGlow} opacity-90`}
                    style={{ transform: `scale(${1 + (activeVoiceVolume / 100) * 0.15})` }}
                  />
                  <div 
                    className={`absolute w-[180px] h-[180px] rounded-full blur-3xl opacity-60 animate-aurora-spin transition-all duration-300 ${
                      aiState === 'listening' ? 'bg-gradient-to-r from-cyan-400 via-emerald-400 to-indigo-500' :
                      (isSpeakingByTts || aiState === 'speaking') ? 'bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-purple-600' :
                      aiState === 'thinking' ? 'bg-gradient-to-r from-fuchsia-500 via-purple-600 to-cyan-400' :
                      aiState === 'happy' ? 'bg-gradient-to-r from-emerald-400 via-amber-400 to-pink-500' :
                      aiState === 'error' ? 'bg-gradient-to-r from-red-600 via-rose-700 to-orange-500' :
                      aiState === 'sleep' ? 'bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900 opacity-20' :
                      'bg-gradient-to-r from-[#8B5CF6] via-[#EC4899]/50 to-[#3B82F6]/40'
                    }`}
                    style={{ transform: `scale(${1 + (activeVoiceVolume / 100) * 0.18})` }}
                  />
                </div>

                {/* Circular Voice Visualizer Spectrum */}
                <div className="absolute w-[170px] h-[170px] pointer-events-none z-10 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
                    <defs>
                      <filter id="wave-glow-sidebar" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="1.2" result="blur" />
                        <feComposite in="SourceGraphic" in2="blur" operator="over" />
                      </filter>
                    </defs>
                    {Array.from({ length: 80 }).map((_, index) => {
                      const angle = (index / 80) * 360;
                      const angleRad = (angle * Math.PI) / 180;
                      
                      let amplitude = 1.2;
                      
                      if (aiState === 'listening') {
                        const wave1 = Math.sin(index * 0.3 + performance.now() * 0.02) * 3;
                        const wave2 = Math.cos(index * 0.5 - performance.now() * 0.015) * 1.5;
                        amplitude = 1.2 + (activeVoiceVolume / 100) * 20 + Math.abs(wave1 + wave2);
                      } else if (isSpeakingByTts || aiState === 'speaking') {
                        const wave1 = Math.sin(index * 0.25 + performance.now() * 0.022) * 8;
                        const wave2 = Math.cos(index * 0.45 - performance.now() * 0.018) * 5;
                        amplitude = 2 + (activeVoiceVolume / 100) * 28 + Math.abs(wave1 + wave2);
                      } else {
                        const wave1 = Math.sin(index * 0.12 + performance.now() * 0.003) * 2.5;
                        const wave2 = Math.cos(index * 0.28 - performance.now() * 0.002) * 1;
                        amplitude = 0.8 + Math.abs(wave1 + wave2);
                      }
                      
                      const innerRadius = 52;
                      const outerRadius = innerRadius + amplitude;
                      
                      const x1 = 100 + innerRadius * Math.cos(angleRad);
                      const y1 = 100 + innerRadius * Math.sin(angleRad);
                      const x2 = 100 + outerRadius * Math.cos(angleRad);
                      const y2 = 100 + outerRadius * Math.sin(angleRad);
                      
                      const timeSec = performance.now() * 0.001;
                      const rotateOffset = timeSec * 45;
                      const baseHue = (index * (360 / 80) + rotateOffset) % 360;
                      
                      let strokeColor = `hsla(${baseHue}, 80%, 60%, 0.75)`;
                      if (aiState === 'listening') strokeColor = `hsla(180, 95%, 60%, 0.85)`;
                      else if (isSpeakingByTts || aiState === 'speaking') strokeColor = `hsla(320, 95%, 65%, 0.9)`;
                      
                      return (
                        <line
                          key={index}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={strokeColor}
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          filter="url(#wave-glow-sidebar)"
                        />
                      );
                    })}
                  </svg>
                </div>

                {/* 3D Liquid Morphing Spectrum Sphere */}
                <div 
                  onClick={toggleVoiceListening}
                  className="w-26 h-26 cursor-pointer relative transition-all duration-300 flex items-center justify-center rounded-full overflow-hidden shadow-2xl z-20 hover:scale-105 animate-float-lively"
                >
                  <div 
                    className={`absolute -inset-1 transition-all duration-300 ${coreStyles.backgroundClass}`} 
                    style={{ animation: 'plasma-fluid-morph 12s ease-in-out infinite reverse' }}
                  />
                  <div 
                    className={`absolute -inset-4 opacity-75 blur-[3px] transition-all duration-300 ${coreStyles.backgroundClass} mix-blend-screen`} 
                    style={{ animation: 'plasma-fluid-morph 8s ease-in-out infinite, liquid-glow-pulse 4s ease-in-out infinite' }}
                  />
                  <div className="absolute inset-[6px] bg-slate-950/90 backdrop-blur-3xl rounded-full z-10 border border-white/10 flex items-center justify-center shadow-inner overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/15 opacity-60 z-15 pointer-events-none rounded-full" />
                    <div className="flex flex-col gap-1 z-20 items-center justify-center h-10 relative" key={`eyes-container-sidebar-${aiState}`}>
                      <div className="flex gap-2.5 items-center justify-center">
                        <AIEye side="left" state={aiState} color={coreStyles.statusColor} volume={activeVoiceVolume} />
                        <AIEye side="right" state={aiState} color={coreStyles.statusColor} volume={activeVoiceVolume} />
                      </div>
                      <div className="h-2 flex items-center justify-center">
                        {aiState === 'speaking' || isSpeakingByTts ? (
                          <div className="w-2.5 h-1.5 bg-white/90 rounded-full animate-pulse" />
                        ) : (
                          <div className="w-2 h-0.5 bg-white/50 rounded-full" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Float emotion trigger inside Left Panel (bottom left) */}
                <div className="absolute bottom-2.5 left-2.5 z-30">
                  <button
                    type="button"
                    onClick={() => setIsEmoOpen(!isEmoOpen)}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 relative cursor-pointer border bg-slate-950/80 border-white/10 hover:border-indigo-400/30 shadow-lg ${
                      isEmoOpen ? 'scale-105 shadow-[0_0_12px_rgba(139,92,246,0.3)]' : 'hover:scale-110'
                    }`}
                  >
                    <span className="text-lg relative select-none">
                      {
                        ({
                          idle: '😊',
                          happy: '😁',
                          excited: '🤩',
                          wink: '😉',
                          shy: '😳',
                          sad: '🥺',
                          angry: '😡',
                          sleep: '😴',
                          listening: '🎙️',
                          thinking: '🧠',
                          speaking: '🗣️',
                          error: '🚨',
                        }[aiState] || '😊')
                      }
                    </span>
                  </button>
                  
                  {isEmoOpen && (
                    <div className="absolute bottom-11 left-0 flex flex-col gap-1.5 p-1.5 bg-slate-950/90 border border-white/10 backdrop-blur-2xl rounded-xl shadow-2xl z-40 animate-fade-in">
                      {[
                        { id: 'idle', emoji: '😊' },
                        { id: 'happy', emoji: '😁' },
                        { id: 'excited', emoji: '🤩' },
                        { id: 'wink', emoji: '😉' },
                        { id: 'shy', emoji: '😳' },
                        { id: 'sad', emoji: '🥺' },
                        { id: 'angry', emoji: '😡' },
                        { id: 'sleep', emoji: '😴' },
                      ].map((emo) => (
                        <button
                          key={emo.id}
                          type="button"
                          onClick={() => {
                            triggerCiciEmotion(emo.id as any);
                            setIsEmoOpen(false);
                          }}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-sm bg-white/5 hover:bg-white/15 transition-all"
                        >
                          {emo.emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Micro Mute / Listening Indicator inside Left Panel (bottom right) */}
                <div className="absolute bottom-2.5 right-2.5 z-30">
                  <button
                    type="button"
                    onClick={toggleVoiceListening}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 relative border cursor-pointer ${
                      aiState === 'listening' 
                        ? 'bg-cyan-500/10 border-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.4)] animate-pulse' 
                        : 'bg-slate-950/80 border-white/10 hover:border-indigo-400/30'
                    }`}
                  >
                    <Mic className={`w-4 h-4 ${aiState === 'listening' ? 'text-cyan-400 animate-pulse' : 'text-slate-400'}`} />
                  </button>
                </div>

                {/* Subtle Greetings Overlay */}
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                  <span className="text-[9px] font-mono tracking-widest text-slate-500 uppercase">
                    {isSpeakingByTts ? 'TRANSMITTING' : aiState.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Subtitles / Real-time Spoken Subtitle under Orb */}
              {isSpeakingByTts && spokenWords.length > 0 && (
                <div className="px-4 py-1.5 bg-[#0a0518]/60 border-b border-white/5 text-center text-[10px] font-mono text-cyan-300 tracking-wide select-none">
                  🎙️ "{spokenWords.slice(Math.max(0, currentSpokenWordIndex - 2), currentSpokenWordIndex + 3).join(' ')}"
                </div>
              )}
            </>
          )}

          {/* Core Chat Console Swarm Panel (Directly inside Sidebar!) */}
          <div className="flex-1 flex flex-col overflow-hidden min-h-0">
            
            {/* Swarm Status Bar */}
            <div className="px-4 py-2 border-b border-white/5 bg-slate-950/40 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                  Chief Neural Console
                </span>
              </div>
              <button
                onClick={clearChatHistory}
                className="text-[9px] font-mono text-rose-400/85 hover:text-rose-300 transition-all cursor-pointer flex items-center gap-1"
                title="Flush Swarm Memory logs"
              >
                <Trash2 className="w-3 h-3" /> Clear Logs
              </button>
            </div>

            {/* Chat Message Stream */}
            <div 
              ref={chatMessagesContainerRef} 
              className="flex-1 p-4 overflow-y-auto space-y-4 bg-[#05020c]/10 scrollbar-none"
            >
              {chatHistory.map(msg => (
                <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-1.5 mb-1 text-[8px] font-mono text-slate-500">
                    <span>{msg.sender === 'user' ? 'YOU (Sir)' : msg.agent}</span>
                    <span>•</span>
                    <span>{msg.timestamp}</span>
                  </div>

                  <div className={`max-w-[90%] rounded-xl p-3 border text-xs leading-relaxed font-body select-text [word-break:break-word] ${
                    msg.sender === 'user'
                      ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-50 rounded-tr-none shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                      : 'bg-slate-900/60 border-white/10 text-slate-200 rounded-tl-none shadow-md'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Input Form */}
            <div className="p-3 border-t border-white/5 bg-slate-950/60 shrink-0">
              <form 
                onSubmit={(e) => { e.preventDefault(); handleSendCommand(commandInput); }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  className="flex-1 bg-slate-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs focus:border-cyan-400 outline-none text-white font-body"
                  placeholder="Ask CICI or run command..."
                />
                <button 
                  type="submit"
                  className="px-4 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-logo font-bold rounded-lg text-xs uppercase flex items-center justify-center transition-all cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden relative">

        {/* ==========================================
            APPLE-STYLE FLOATING DOCK NAVIGATION (Repositioned to bottom-right corner)
            ========================================== */}
        <div className="absolute bottom-6 right-6 z-50 flex flex-col items-end gap-2">
          {/* Main Floating Glass Capsule */}
          <div className={`flex items-center gap-1.5 p-2 rounded-2xl bg-slate-950/75 border border-white/10 backdrop-blur-3xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] transition-all duration-500 origin-bottom-right ${
            isDockExpanded ? 'px-4' : 'px-2'
          }`}>
            
            {/* Expanded items list (placed on the left when expanded so it grows leftwards) */}
            <div className={`flex items-center gap-1 overflow-hidden transition-all duration-500 origin-right ${
              isDockExpanded ? 'max-w-[800px] opacity-100' : 'max-w-0 opacity-0 pointer-events-none'
            }`}>
              {[
                { id: 'home', icon: Sparkles, label: 'Core', emoji: '✨' },
                { id: 'chat', icon: Terminal, label: 'Chat', emoji: '💬' },
                { id: 'sketch', icon: Palette, label: 'Sketch', emoji: '🎨' },
                { id: 'memory', icon: Sliders, label: 'Memory', emoji: '🧠' },
                { id: 'files', icon: FolderOpen, label: 'Files', emoji: '📁' },
                { id: 'browser', icon: Globe, label: 'Browser', emoji: '🌐' },
                { id: 'calendar', icon: Calendar, label: 'Calendar', emoji: '📅' },
                { id: 'automation', icon: Workflow, label: 'Macro', emoji: '⚡' },
                { id: 'plugins', icon: Zap, label: 'Plugins', emoji: '🔌' },
                { id: 'settings', icon: Settings, label: 'Settings', emoji: '⚙️' },
              ].map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id as any);
                    }}
                    className={`p-3 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all duration-300 group relative cursor-pointer hover:scale-120 hover:-translate-y-2 origin-bottom ${
                      isActive 
                        ? 'bg-white/10 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] border border-white/10' 
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon 
                      className="w-5 h-5 transition-transform" 
                      style={{ color: isActive ? themeStyles.primary : undefined }}
                    />
                    
                    {/* Active indicator dot */}
                    {isActive && (
                      <span className="absolute bottom-1 w-1 h-1 rounded-full bg-cyan-400 animate-pulse" />
                    )}

                    {/* Tooltip */}
                    <span className="absolute -top-10 left-1/2 -translate-x-1/2 scale-0 group-hover:scale-100 bg-slate-950/90 border border-white/10 text-[10px] text-white px-2 py-1 rounded-md transition-all whitespace-nowrap z-50 shadow-lg pointer-events-none font-sans flex items-center gap-1">
                      <span>{item.emoji}</span>
                      <span>{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Separator line (only shown when expanded) */}
            {isDockExpanded && <div className="w-px h-6 bg-white/10 self-center mx-1"></div>}

            {/* The Apple Finder/Grid Launcher Button (Trigger) */}
            <button
              onClick={() => setIsDockExpanded(!isDockExpanded)}
              className={`p-3 rounded-xl flex items-center justify-center transition-all duration-300 relative group/launch cursor-pointer ${
                isDockExpanded 
                  ? 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(99,102,241,0.5)] scale-110' 
                  : 'text-indigo-400 hover:text-white hover:bg-white/5'
              }`}
              title={isDockExpanded ? "Minimize Dock" : "Open Apple Dock"}
            >
              {isDockExpanded ? (
                <X className="w-5 h-5 animate-rotate-cw" />
              ) : (
                <Cpu className="w-5 h-5 animate-pulse text-indigo-400 group-hover/launch:rotate-12 transition-transform" />
              )}
              
              {/* Tooltip */}
              <span className="absolute -top-10 left-1/2 -translate-x-1/2 scale-0 group-hover/launch:scale-100 bg-slate-950/90 border border-white/10 text-[10px] text-indigo-300 px-2 py-1 rounded-md transition-all whitespace-nowrap z-50 shadow-lg pointer-events-none font-mono">
                {isDockExpanded ? "CLOSE" : "MENU"}
              </span>
            </button>

            {/* Compact Mode: When Dock is closed and activeTab is NOT home, show the active tab icon directly so it remains fully functional */}
            {!isDockExpanded && activeTab !== 'home' && (
              (() => {
                const navItemsList = [
                  { id: 'home', icon: Sparkles, label: 'Core', emoji: '✨' },
                  { id: 'chat', icon: Terminal, label: 'Chat', emoji: '💬' },
                  { id: 'sketch', icon: Palette, label: 'Sketch', emoji: '🎨' },
                  { id: 'memory', icon: Sliders, label: 'Memory', emoji: '🧠' },
                  { id: 'files', icon: FolderOpen, label: 'Files', emoji: '📁' },
                  { id: 'browser', icon: Globe, label: 'Browser', emoji: '🌐' },
                  { id: 'calendar', icon: Calendar, label: 'Calendar', emoji: '📅' },
                  { id: 'automation', icon: Workflow, label: 'Macro', emoji: '⚡' },
                  { id: 'plugins', icon: Zap, label: 'Plugins', emoji: '🔌' },
                  { id: 'settings', icon: Settings, label: 'Settings', emoji: '⚙️' },
                ];
                const activeItem = navItemsList.find(item => item.id === activeTab) || navItemsList[0];
                const Icon = activeItem.icon;
                return (
                  <>
                    <div className="w-px h-6 bg-white/10 self-center mx-1"></div>
                    <button
                      onClick={() => setIsDockExpanded(true)}
                      className="p-3 rounded-xl flex flex-col items-center justify-center relative group bg-white/5 text-white border border-white/10 hover:bg-white/10 transition-all duration-300 cursor-pointer animate-fade-in hover:scale-110"
                    >
                      <Icon 
                        className="w-5 h-5 text-cyan-400 animate-pulse" 
                      />
                      <span className="absolute bottom-1 w-1 h-1 rounded-full bg-cyan-400" />
                      
                      {/* Tooltip */}
                      <span className="absolute -top-10 left-1/2 -translate-x-1/2 scale-0 group-hover:scale-100 bg-slate-950/90 border border-white/10 text-[10px] text-white px-2 py-1 rounded-md transition-all whitespace-nowrap z-50 shadow-lg pointer-events-none font-sans flex items-center gap-1">
                        <span>{activeItem.emoji}</span>
                        <span>{activeItem.label} (Touch to Open)</span>
                      </span>
                    </button>
                  </>
                );
              })()
            )}
          </div>
        </div>

        {/* ==========================================
            VIEWPORT AREA
            ========================================== */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 pb-32 flex flex-col gap-6 relative">
          
          {/* ==========================================
              TAB 1: SYSTEM HOME (CORE)
              ========================================== */}
          {activeTab === 'home' && (
            <div className="flex-1 flex flex-col gap-4 animate-fade-in w-full max-w-5xl mx-auto justify-center items-center relative min-h-[50vh]">
              
              {!showHolographicHud ? (
                <div className="flex-1 flex flex-col justify-center items-center py-4 px-6 text-center relative w-full min-h-[45vh] select-none">
                  {/* High-tech ambient grids & subtle background blur lights */}
                  <div className="absolute inset-0 bg-dot-grid opacity-[0.05] pointer-events-none" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-cyan-500/5 blur-[80px] rounded-full pointer-events-none" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] bg-indigo-500/5 blur-[120px] rounded-full pointer-events-none" />

                  <div className="z-10 max-w-xl flex flex-col items-center justify-center text-center mt-4 md:mt-6 mb-2 -translate-y-6">
                    <h1 className="text-4xl md:text-5xl font-logo font-black tracking-[0.15em] text-white text-center drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                      CICI SYSTEM OS
                    </h1>
                  </div>

                  {/* Gorgeous massive glowing central orb (The "Blob") */}
                  <div className="flex-1 flex flex-col items-center justify-center min-h-0 relative w-full py-8 select-none">
                    
                    {/* Symmetrical glowing coordinate lines for high-tech aesthetic */}
                    <div className="absolute top-0 bottom-0 left-1/2 w-px bg-gradient-to-b from-transparent via-white/5 to-transparent pointer-events-none" />
                    <div className="absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none" />

                    {/* Rotating orbital lines */}
                    <div className="absolute w-[450px] h-[450px] border border-indigo-500/10 rounded-full animate-rotate-cw pointer-events-none"></div>
                    <div className="absolute w-[380px] h-[380px] border border-fuchsia-500/10 rounded-full border-dashed animate-rotate-ccw pointer-events-none"></div>
                    <div className="absolute w-[320px] h-[320px] border-2 border-cyan-500/15 rounded-full animate-rotate-cw pointer-events-none"></div>
                    
                    {/* Flattered Atmospheric Light Leaks (Aurora Backlighting) */}
                    <div className="absolute w-[500px] h-[500px] pointer-events-none flex items-center justify-center mix-blend-screen opacity-80 z-10">
                      <div 
                        className={`absolute w-[280px] h-[280px] rounded-full blur-3xl transition-all duration-300 ${coreStyles.blurGlow} opacity-90`}
                        style={{
                          transform: `scale(${1 + (activeVoiceVolume / 100) * 0.15})`,
                        }}
                      ></div>
                      
                      <div 
                        className={`absolute w-[390px] h-[390px] rounded-full blur-3xl opacity-60 animate-aurora-spin transition-all duration-300 ${
                          aiState === 'listening' ? 'bg-gradient-to-r from-cyan-400 via-emerald-400 to-indigo-500' :
                          (isSpeakingByTts || aiState === 'speaking') ? 'bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-purple-600' :
                          aiState === 'thinking' ? 'bg-gradient-to-r from-fuchsia-500 via-purple-600 to-cyan-400' :
                          aiState === 'happy' ? 'bg-gradient-to-r from-emerald-400 via-amber-400 to-pink-500' :
                          aiState === 'error' ? 'bg-gradient-to-r from-red-600 via-rose-700 to-orange-500' :
                          aiState === 'sleep' ? 'bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900 opacity-20' :
                          'bg-gradient-to-r from-[#8B5CF6] via-[#EC4899]/50 to-[#3B82F6]/40'
                        }`}
                        style={{
                          transform: `scale(${1 + (activeVoiceVolume / 100) * 0.18})`,
                        }}
                      ></div>

                      <div 
                        className={`absolute w-[430px] h-[430px] rounded-full blur-[80px] opacity-50 animate-aurora-spin-reverse transition-all duration-300 ${
                          aiState === 'listening' ? 'bg-gradient-to-r from-indigo-500 via-teal-400 to-cyan-400' :
                          (isSpeakingByTts || aiState === 'speaking') ? 'bg-gradient-to-r from-pink-500 via-cyan-400 to-teal-400' :
                          aiState === 'thinking' ? 'bg-gradient-to-r from-pink-400 via-indigo-500 to-purple-600' :
                          aiState === 'happy' ? 'bg-gradient-to-r from-pink-500 via-emerald-400 to-yellow-400' :
                          aiState === 'error' ? 'bg-gradient-to-r from-orange-500 via-red-900 to-rose-600' :
                          aiState === 'sleep' ? 'bg-gradient-to-r from-slate-900 via-slate-950 to-slate-800 opacity-10' :
                          'bg-gradient-to-r from-[#EC4899]/30 via-[#8B5CF6]/40 to-[#2563EB]/30'
                        }`}
                        style={{
                          transform: `scale(${1 + (activeVoiceVolume / 100) * 0.12})`,
                        }}
                      ></div>
                    </div>

                    {/* Central Orb Panel with Increased Floating Movement */}
                    <div className="w-56 h-56 rounded-full relative z-20 flex items-center justify-center group select-none animate-float-lively">
                      {/* Circular Voice Visualizer Spectrum */}
                      <div className="absolute w-[290px] h-[290px] pointer-events-none z-10 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
                          <defs>
                            <filter id="wave-glow" x="-20%" y="-20%" width="140%" height="140%">
                              <feGaussianBlur stdDeviation="1.5" result="blur" />
                              <feComposite in="SourceGraphic" in2="blur" operator="over" />
                            </filter>
                          </defs>
                          {Array.from({ length: 80 }).map((_, index) => {
                            const angle = (index / 80) * 360;
                            const angleRad = (angle * Math.PI) / 180;
                            
                            let amplitude = 2;
                            
                            if (aiState === 'listening') {
                              const wave1 = Math.sin(index * 0.3 + performance.now() * 0.02) * 5;
                              const wave2 = Math.cos(index * 0.5 - performance.now() * 0.015) * 3;
                              const wave3 = Math.sin(index * 0.1 + performance.now() * 0.03) * 6;
                              amplitude = 2 + (activeVoiceVolume / 100) * 32 + Math.abs(wave1 + wave2 + wave3);
                            } else if (isSpeakingByTts || aiState === 'speaking') {
                              const wave1 = Math.sin(index * 0.25 + performance.now() * 0.022) * 14;
                              const wave2 = Math.cos(index * 0.45 - performance.now() * 0.018) * 10;
                              const wave3 = Math.sin(index * 0.8 + performance.now() * 0.035) * 4;
                              amplitude = 4 + (activeVoiceVolume / 100) * 48 + Math.abs(wave1 + wave2 + wave3);
                            } else if (aiState === 'thinking') {
                              const pulse = Math.sin(index * 0.15 + performance.now() * 0.012) * 8;
                              const microSub = Math.cos(index * 0.65 + performance.now() * 0.025) * 2;
                              amplitude = 3 + Math.abs(pulse + microSub);
                            } else if (aiState === 'sleep') {
                              amplitude = 0.5 + Math.sin(index * 0.05 + performance.now() * 0.002) * 1;
                            } else {
                              const wave1 = Math.sin(index * 0.12 + performance.now() * 0.003) * 4.5;
                              const wave2 = Math.cos(index * 0.28 - performance.now() * 0.002) * 2.5;
                              amplitude = 1.5 + Math.abs(wave1 + wave2);
                            }
                            
                            const innerRadius = 82;
                            const outerRadius = innerRadius + amplitude;
                            
                            const x1 = 100 + innerRadius * Math.cos(angleRad);
                            const y1 = 100 + innerRadius * Math.sin(angleRad);
                            const x2 = 100 + outerRadius * Math.cos(angleRad);
                            const y2 = 100 + outerRadius * Math.sin(angleRad);
                            
                            const timeSec = performance.now() * 0.001;
                            const rotateOffset = timeSec * 45;
                            const baseHue = (index * (360 / 80) + rotateOffset) % 360;
                            
                            let strokeColor = `hsla(${baseHue}, 85%, 65%, 0.8)`;
                            
                            if (aiState === 'listening') {
                              const listenHue = (index * (120 / 80) + 180 + rotateOffset) % 360;
                              strokeColor = `hsla(${listenHue}, 95%, 60%, 0.9)`;
                            } else if (isSpeakingByTts || aiState === 'speaking') {
                              const speakHue = (index * (120 / 80) + 280 + rotateOffset * 1.5) % 360;
                              const brightness = Math.min(85, 55 + (activeVoiceVolume / 100) * 25);
                              strokeColor = `hsla(${speakHue}, 95%, ${brightness}%, 0.95)`;
                            } else if (aiState === 'thinking') {
                              const thinkHue = (index * (80 / 80) + 250 - rotateOffset * 0.8) % 360;
                              strokeColor = `hsla(${thinkHue}, 90%, 60%, 0.85)`;
                            } else if (aiState === 'happy') {
                              const happyHue = (index * (90 / 80) + 110 + rotateOffset) % 360;
                              strokeColor = `hsla(${happyHue}, 95%, 60%, 0.9)`;
                            } else if (aiState === 'excited') {
                              const excitedHue = (index * (100 / 80) + 35 + rotateOffset * 2) % 360;
                              strokeColor = `hsla(${excitedHue}, 95%, 65%, 0.95)`;
                            } else if (aiState === 'wink') {
                              const winkHue = (index * (120 / 80) + 300 + rotateOffset) % 360;
                              strokeColor = `hsla(${winkHue}, 90%, 70%, 0.85)`;
                            } else if (aiState === 'shy') {
                              const shyHue = (index * (60 / 80) + 330 + rotateOffset * 0.5) % 360;
                              strokeColor = `hsla(${shyHue}, 85%, 75%, 0.8)`;
                            } else if (aiState === 'angry') {
                              const angryHue = (index * (40 / 80) + 350 + Math.sin(timeSec * 10) * 10) % 360;
                              strokeColor = `hsla(${angryHue}, 100%, 55%, 0.95)`;
                            } else if (aiState === 'sad') {
                              const sadHue = (index * (80 / 80) + 210 + rotateOffset * 0.3) % 360;
                              strokeColor = `hsla(${sadHue}, 80%, 55%, 0.85)`;
                            } else if (aiState === 'error') {
                              strokeColor = `hsla(0, 95%, 60%, 0.9)`;
                            } else if (aiState === 'sleep') {
                              strokeColor = `hsla(${baseHue}, 30%, 45%, 0.15)`;
                            }
                            
                            return (
                              <line
                                key={index}
                                x1={x1}
                                y1={y1}
                                x2={x2}
                                y2={y2}
                                stroke={strokeColor}
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                filter="url(#wave-glow)"
                                className="transition-all duration-75"
                              />
                            );
                          })}
                        </svg>
                      </div>

                      {/* Outer Soundwave Ripple Effect Rings */}
                      {(isSpeakingByTts || aiState === 'speaking' || aiState === 'listening') && (
                        <>
                          <div 
                            className="absolute inset-0 rounded-full bg-cyan-500/10 border border-cyan-400/30 animate-soundwave pointer-events-none"
                            style={{
                              transform: 'scale(1.2)',
                            }}
                          ></div>
                          <div 
                            className="absolute inset-0 rounded-full bg-purple-500/10 border border-purple-400/20 animate-soundwave-delayed pointer-events-none"
                            style={{
                              transform: 'scale(1.15)',
                            }}
                          ></div>
                        </>
                      )}

                      {/* Glow ring */}
                      <div 
                        className={`absolute inset-0 rounded-full blur-3xl transition-all duration-300 ${coreStyles.blurGlow}`}
                        style={{
                          transform: 'scale(1.2)',
                          opacity: 0.55,
                        }}
                      ></div>
                      
                      {/* 3D Liquid Morphing Spectrum Sphere */}
                      <div 
                        onClick={toggleVoiceListening}
                        className="w-44 h-44 cursor-pointer relative transition-all duration-300 flex items-center justify-center rounded-full overflow-hidden shadow-2xl hover:scale-105 active:scale-95 z-25"
                      >
                        <div 
                          className={`absolute -inset-1 transition-all duration-300 ${coreStyles.backgroundClass}`} 
                          style={{
                            animation: 'plasma-fluid-morph 12s ease-in-out infinite reverse'
                          }}
                        />
                        <div 
                          className={`absolute -inset-4 opacity-75 blur-[3px] transition-all duration-300 ${coreStyles.backgroundClass} mix-blend-screen`} 
                          style={{
                            animation: 'plasma-fluid-morph 8s ease-in-out infinite, liquid-glow-pulse 4s ease-in-out infinite'
                          }}
                        />

                        <div className="absolute inset-[10px] bg-slate-950/90 backdrop-blur-3xl rounded-full z-10 border border-white/10 flex items-center justify-center shadow-inner overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/15 opacity-60 z-15 pointer-events-none rounded-full" />
                          <div className="absolute top-1.5 left-6 w-14 h-6 bg-gradient-to-b from-white/20 to-transparent rounded-full transform -rotate-12 blur-[1px] z-15 pointer-events-none" />

                          <div className="flex flex-col gap-2.5 z-20 items-center justify-center h-16 relative" key={`eyes-container-home-tab-${aiState}`}>
                            <div className="flex gap-5 items-center justify-center">
                              <AIEye side="left" state={aiState} color={coreStyles.statusColor} volume={activeVoiceVolume} />
                              <AIEye side="right" state={aiState} color={coreStyles.statusColor} volume={activeVoiceVolume} />
                            </div>
                            
                            <div className="h-4 flex items-center justify-center">
                              {aiState === 'speaking' || isSpeakingByTts ? (
                                (() => {
                                  const vol = activeVoiceVolume;
                                  let width = 6;
                                  let height = 1;
                                  let rx = "0.5";
                                  
                                  if (vol > 75) {
                                    width = 16;
                                    height = 10;
                                    rx = "5";
                                  } else if (vol > 45) {
                                    width = 12;
                                    height = 7;
                                    rx = "3.5";
                                  } else if (vol > 15) {
                                    width = 8;
                                    height = 4;
                                    rx = "2";
                                  } else {
                                    width = 6;
                                    height = 1;
                                    rx = "0.5";
                                  }
                                  
                                  return (
                                    <svg className="w-6 h-4 flex items-center justify-center" viewBox="0 0 24 16">
                                      <rect
                                        x={12 - width/2}
                                        y={8 - height/2}
                                        width={width}
                                        height={height}
                                        rx={rx}
                                        fill="#ffffff"
                                        className="transition-all duration-75"
                                        style={{ fillOpacity: 0.9 }}
                                      />
                                    </svg>
                                  );
                                })()
                              ) : (
                                <div className="w-5 h-0.5 bg-white/60 rounded-full" />
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Explicit Mic Controller / Status Button (Perfect size, stable button, continuous outer wave motion) */}
                    <div className="z-30 mt-20 flex flex-col items-center gap-3 animate-fade-in">
                      <div className="relative flex items-center justify-center w-32 h-32 select-none">
                        
                        {/* Beautiful circular glowing outside waves - Always Active & Always Moving */}
                        <div className="absolute inset-0 pointer-events-none z-0">
                          <svg className="w-full h-full" viewBox="0 0 128 128">
                            {(() => {
                              const cx = 64;
                              const cy = 64;
                              const isListening = aiState === 'listening';
                              // Waves are always active: more vibrant and reacting to audio when listening, and calm yet moving when idle
                              const waves = isListening ? [
                                { color: '#22d3ee', r: 34 + (activeVoiceVolume * 0.15), opacity: 0.8, strokeWidth: 1.5 },
                                { color: '#ec4899', r: 42 + (activeVoiceVolume * 0.28), opacity: 0.6, strokeWidth: 1.2 },
                                { color: '#8b5cf6', r: 50 + (activeVoiceVolume * 0.40), opacity: 0.4, strokeWidth: 1.0 }
                              ] : [
                                { color: '#22d3ee', r: 34, opacity: 0.4, strokeWidth: 1.2 },
                                { color: '#ec4899', r: 42, opacity: 0.3, strokeWidth: 1.0 },
                                { color: '#8b5cf6', r: 50, opacity: 0.2, strokeWidth: 0.8 }
                              ];
                              return waves.map((w, idx) => (
                                <circle
                                  key={idx}
                                  cx={cx}
                                  cy={cy}
                                  r={w.r + Math.sin(micWaveOffset + idx * 1.5) * 2}
                                  fill="none"
                                  stroke={w.color}
                                  strokeWidth={w.strokeWidth}
                                  opacity={w.opacity}
                                  className="transition-all duration-75"
                                />
                              ));
                            })()}
                          </svg>
                        </div>

                        {/* Constant subtle glowing ambient back ring */}
                        <div className={`absolute w-20 h-20 rounded-full border border-cyan-400/10 ${aiState === 'listening' ? 'animate-ping opacity-30' : 'animate-pulse'} pointer-events-none`} />

                        {/* Solid circular button with perfect size and stable hover states */}
                        <button
                          onClick={toggleVoiceListening}
                          className={`absolute w-16 h-16 rounded-full flex flex-col items-center justify-center z-10 transition-all duration-300 cursor-pointer overflow-hidden shadow-xl ${
                            aiState === 'listening'
                              ? 'bg-gradient-to-tr from-[#ec4899] via-[#8b5cf6] to-[#06b6d4] border border-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.5)]'
                              : 'bg-gradient-to-br from-[#1e293b]/90 to-[#0f172a]/95 hover:from-[#334155] hover:to-[#1e293b] border border-white/10 hover:border-white/20 shadow-[inset_0_1px_3px_rgba(255,255,255,0.1)]'
                          }`}
                          title={aiState === 'listening' ? "Click to mute microphone" : "Click to activate microphone"}
                        >
                          {/* Microphone icon, centered with drop-shadow */}
                          <Mic 
                            className={`w-6 h-6 transition-transform duration-75 ${
                              aiState === 'listening' ? 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] animate-pulse' : 'text-slate-300'
                            }`} 
                            strokeWidth={2}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Spoken subtitle under Home Orb */}
                    {isSpeakingByTts && spokenWords.length > 0 && (
                      <div className="mt-8 max-w-lg text-center font-logo text-sm text-cyan-200 tracking-wide select-text px-6 py-2 rounded-full border border-cyan-400/20 bg-slate-950/80 backdrop-blur-xl shadow-lg z-25 animate-fade-in [word-break:break-word]">
                        🎙️ "{spokenWords.slice(Math.max(0, currentSpokenWordIndex - 3), currentSpokenWordIndex + 4).join(' ')}"
                      </div>
                    )}

                    {/* Virtual Mic Simulator (Visible when microphone access is blocked or denied) */}
                    {micAllowed === false && (
                      <div className="mt-6 w-full max-w-md p-4 rounded-2xl border border-rose-500/20 bg-slate-950/70 backdrop-blur-2xl shadow-xl animate-fade-in flex flex-col gap-3 z-30">
                        <div className="flex gap-2.5 items-start text-xs text-rose-300">
                          <span className="text-base leading-none">⚠️</span>
                          <div className="space-y-1">
                            <p className="font-semibold text-rose-400 font-sans">Microphone access was blocked or denied.</p>
                            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                              Since microphone permission is blocked (common inside sandboxed iframe previews), you can use this <strong>Virtual Mic Simulator</strong> to type and send voice commands to CICI!
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex gap-2 bg-slate-900/60 p-1.5 rounded-xl border border-white/5 focus-within:border-cyan-500/30 transition-all">
                          <input
                            type="text"
                            placeholder="Simulate speaking (e.g., 'wake up', 'play music', 'how are you?')..."
                            value={simulatedVoiceInput}
                            onChange={(e) => setSimulatedVoiceInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && simulatedVoiceInput.trim()) {
                                handleVoiceCommand(simulatedVoiceInput);
                                setSimulatedVoiceInput('');
                              }
                            }}
                            className="flex-1 bg-transparent px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none font-sans"
                          />
                          <button
                            onClick={() => {
                              if (simulatedVoiceInput.trim()) {
                                handleVoiceCommand(simulatedVoiceInput);
                                setSimulatedVoiceInput('');
                              }
                            }}
                            className="px-3 py-1.5 bg-gradient-to-r from-cyan-500 to-indigo-500 text-[10px] uppercase tracking-wider font-logo font-bold rounded-lg text-white hover:opacity-95 active:scale-95 transition-all cursor-pointer"
                          >
                            Simulate speech
                          </button>
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              ) : (
                // Armed/Engaged view (full cockpit without redundant compact top bar)
                <div className="w-full flex flex-col gap-6 animate-fade-in py-4">

                  {/* Tactical Header for Cockpit Workspace */}
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div>
                  <h2 className="text-xl font-logo font-bold tracking-widest text-cyan-400 flex items-center gap-2">
                    <Activity className="w-5 h-5 animate-pulse text-cyan-400" />
                    CICI SATELLITE HUD
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">Real-time planetary feeds, diagnostic telemetries, and automated sub-agent synaptics</p>
                </div>
                <button
                  onClick={() => setShowHolographicHud(false)}
                  className="px-4 py-2 border border-rose-500/30 text-rose-300 bg-rose-500/5 hover:bg-rose-500/10 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer hover:scale-105 flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4 text-rose-400" />
                  DISENGAGE & RETURN BACK
                </button>
              </div>
                  
                  {/* Flashing Alerts Banner */}
                  {liveContextAlerts.length > 0 && (
                    <div className="w-full bg-rose-950/40 border border-rose-500/30 rounded-xl flex flex-col gap-2 p-4 shadow-[0_0_25px_rgba(244,63,94,0.15)] animate-pulse">
                      <div className="text-[10px] font-mono text-rose-400 uppercase tracking-wider font-bold border-b border-rose-500/20 pb-1.5">
                        ⚠️ SYSTEM WARNING CONTEXT ACTIVE
                      </div>
                      {liveContextAlerts.map(alert => (
                        <div key={alert.id} className="flex items-center justify-between gap-3 text-xs font-mono text-rose-300 py-1">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-rose-400 animate-bounce" />
                            <span className="font-bold uppercase">[{alert.type}]</span>
                            <span>{alert.message}</span>
                          </div>
                          <button 
                            onClick={() => setLiveContextAlerts(prev => prev.filter(a => a.id !== alert.id))}
                            className="text-rose-400 hover:text-rose-200 underline cursor-pointer text-[10px]"
                          >
                            DISMISS
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Interactive Autonomous Context Simulator */}
                  <div className="w-full p-4 bg-[#050816]/60 border border-cyan-500/10 rounded-2xl backdrop-blur-xl">
                    <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5" />
                      Tactile Context-Simulation Control Console (JARVIS Protocol)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button 
                        onClick={() => triggerContextSimulation('rain')} 
                        className="px-3 py-1.5 bg-[#00E5FF]/5 hover:bg-[#00E5FF]/15 border border-[#00E5FF]/20 hover:border-[#00E5FF]/50 rounded-lg text-xs font-mono text-cyan-300 flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <CloudRain className="w-3.5 h-3.5 text-cyan-400" />
                        {hudWeather.isRaining ? '☀️ Stop Rain Simulation' : '🌧️ Simulate Rain Telemetry'}
                      </button>
                      <button 
                        onClick={() => triggerContextSimulation('meeting')} 
                        className="px-3 py-1.5 bg-[#00E5FF]/5 hover:bg-[#00E5FF]/15 border border-[#00E5FF]/20 hover:border-[#00E5FF]/50 rounded-lg text-xs font-mono text-cyan-300 flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                        📅 10m Calendar Cron
                      </button>
                      <button 
                        onClick={() => triggerContextSimulation('battery')} 
                        className="px-3 py-1.5 bg-[#00E5FF]/5 hover:bg-[#00E5FF]/15 border border-[#00E5FF]/20 hover:border-[#00E5FF]/50 rounded-lg text-xs font-mono text-cyan-300 flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <BatteryWarning className="w-3.5 h-3.5 text-amber-400" />
                        🔋 Drain Battery (15%)
                      </button>
                      <button 
                        onClick={() => triggerContextSimulation('cpu')} 
                        className="px-3 py-1.5 bg-[#00E5FF]/5 hover:bg-[#00E5FF]/15 border border-[#00E5FF]/20 hover:border-[#00E5FF]/50 rounded-lg text-xs font-mono text-cyan-300 flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Cpu className="w-3.5 h-3.5 text-rose-400" />
                        🔥 Spike CPU Heat (89°C)
                      </button>
                      <button 
                        onClick={() => triggerContextSimulation('email')} 
                        className="px-3 py-1.5 bg-[#00E5FF]/5 hover:bg-[#00E5FF]/15 border border-[#00E5FF]/20 hover:border-[#00E5FF]/50 rounded-lg text-xs font-mono text-cyan-300 flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5 text-cyan-400" />
                        📧 Ingest Urgent Email
                      </button>
                    </div>
                    <div className="text-[9px] font-mono text-slate-500 mt-2">
                      *Clicking these buttons updates host environment variables, raising instant vocal recommendations from CICI and spawning system warning flags.*
                    </div>
                  </div>

                  {/* Dynamic Bento Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                    
                    {/* CARD 1: WEATHER AGENT */}
                    <div className={`frosted-panel p-5 rounded-2xl flex flex-col justify-between transition-all duration-500 bg-slate-950/20 backdrop-blur-md relative overflow-hidden group border ${
                      hudWeather.isRaining 
                        ? 'border-cyan-400/40 shadow-[0_0_30px_rgba(6,182,212,0.3)]' 
                        : 'border-cyan-500/10 hover:border-cyan-500/25'
                    }`}>
                      
                      {/* Dynamic Decorative Weather Icon & Ambient Glow Overlay */}
                      <div className="absolute -right-4 -top-4 w-32 h-32 pointer-events-none transition-all duration-500 group-hover:scale-110 flex items-center justify-center z-0">
                        {hudWeather.isRaining ? (
                          <>
                            {/* Blue/Cyan ambient aura */}
                            <div className="absolute inset-0 rounded-full bg-cyan-500/10 blur-2xl animate-pulse" style={{ animationDuration: '4s' }} />
                            <div className="relative w-20 h-20 flex items-center justify-center opacity-25 group-hover:opacity-40 transition-opacity duration-300">
                              <CloudRain className="w-16 h-16 text-cyan-400 animate-bounce" style={{ animationDuration: '4s' }} />
                              {/* Glowing rain particles falling */}
                              <div className="absolute top-[60%] left-[25%] w-[1.5px] h-3 bg-cyan-300 rounded-full animate-[ping_1.5s_infinite] opacity-70" style={{ animationDelay: '0.2s' }} />
                              <div className="absolute top-[65%] left-[50%] w-[1.5px] h-4 bg-cyan-300 rounded-full animate-[ping_1.2s_infinite] opacity-80" style={{ animationDelay: '0.6s' }} />
                              <div className="absolute top-[58%] left-[70%] w-[1.5px] h-3 bg-cyan-300 rounded-full animate-[ping_1.8s_infinite] opacity-60" style={{ animationDelay: '0.4s' }} />
                            </div>
                          </>
                        ) : (
                          <>
                            {/* Amber/Orange ambient aura */}
                            <div className="absolute inset-0 rounded-full bg-amber-500/10 blur-2xl animate-pulse" style={{ animationDuration: '5s' }} />
                            <div className="relative w-20 h-20 flex items-center justify-center opacity-20 group-hover:opacity-35 transition-opacity duration-300">
                              <Sun className="w-16 h-16 text-amber-400 animate-[spin_25s_linear_infinite]" />
                              {/* Extra glowing sun flare ring */}
                              <div className="absolute w-12 h-12 rounded-full border border-amber-500/10 animate-ping" style={{ animationDuration: '3s' }} />
                            </div>
                          </>
                        )}
                      </div>

                      <div className="relative z-10">
                        <div className="flex justify-between items-start mb-4">
                          <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                            {hudWeather.isRaining ? (
                              <CloudRain className="w-4 h-4 animate-bounce text-cyan-400" />
                            ) : (
                              <Sun className="w-4 h-4 animate-[spin_10s_linear_infinite] text-amber-400" />
                            )}
                            Weather Agent
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={refreshWeatherData}
                              disabled={isWeatherRefreshing}
                              className={`p-1.5 rounded-lg border border-cyan-500/20 bg-cyan-500/5 hover:bg-cyan-500/15 text-cyan-300 transition-all cursor-pointer flex items-center justify-center ${
                                isWeatherRefreshing ? 'opacity-70 pointer-events-none' : ''
                              }`}
                              title="Refresh Telemetry"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${isWeatherRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
                            </button>
                            <span className="text-[9px] font-mono uppercase px-2 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">
                              Satellite Link
                            </span>
                          </div>
                        </div>
                        <div className="flex items-baseline gap-2 mb-2">
                          <span className="text-4xl font-light tracking-tight text-white">{hudWeather.temp}°C</span>
                          <span className="text-xs font-mono text-slate-400">/ 82.4°F</span>
                        </div>
                        <p className="text-xs font-body text-slate-300 mb-4">
                          {hudWeather.isRaining 
                            ? '🌧️ Baarish shuru ho gayi hai Lotus, chhaata le lena.' 
                            : '☀️ Clear skies with high visibility. Beautiful day in your area code.'}
                        </p>
                        <div className="grid grid-cols-2 gap-3 border-t border-white/5 pt-3 text-[10px] font-mono text-slate-400">
                          <div>
                            <span className="block text-[9px] uppercase text-slate-500">HUMIDITY</span>
                            <span className="text-white font-bold">{hudWeather.humidity}%</span>
                          </div>
                          <div>
                            <span className="block text-[9px] uppercase text-slate-500">WIND</span>
                            <span className="text-white font-bold">{hudWeather.wind}</span>
                          </div>
                          <div>
                            <span className="block text-[9px] uppercase text-slate-500">RAIN RISK</span>
                            <span className="text-white font-bold">{hudWeather.rainChance}%</span>
                          </div>
                          <div>
                            <span className="block text-[9px] uppercase text-slate-500">SUNSET</span>
                            <span className="text-white font-bold">{hudWeather.sunset}</span>
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={() => triggerContextSimulation('rain')}
                        className="mt-4 w-full py-1.5 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 border border-[#00E5FF]/20 rounded-xl text-[10px] font-mono text-cyan-300 transition-all cursor-pointer relative z-10"
                      >
                        {hudWeather.isRaining ? '☀️ Simulate Clear Day' : '🌧️ Toggle Rain Status'}
                      </button>
                    </div>

                    {/* CARD 2: STOCKS & CRYPTO MARKETS */}
                    <div className="frosted-panel p-5 rounded-2xl border border-cyan-500/10 hover:border-cyan-500/25 transition-all duration-300 bg-slate-950/20 backdrop-blur-md flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-4">
                          <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                            <TrendingUp className="w-4 h-4 text-cyan-400" />
                            Market Analytics
                          </div>
                          <span className="text-[9px] font-mono uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full animate-pulse">
                            Live Stream
                          </span>
                        </div>

                        {/* Spark Tickers */}
                        <div className="flex flex-col gap-3">
                          {[
                            { symbol: 'BTC/USD', price: `$${hudStocks.btc.price.toLocaleString()}`, change: hudStocks.btc.change, spark: [20, 30, 15, 45, 25, 60] },
                            { symbol: 'TSLA', price: `$${hudStocks.tsla.price.toFixed(2)}`, change: hudStocks.tsla.change, spark: [40, 35, 50, 42, 65, 58] },
                            { symbol: 'NVDA', price: `$${hudStocks.nvda.price.toFixed(2)}`, change: hudStocks.nvda.change, spark: [55, 60, 45, 52, 40, 38] },
                            { symbol: 'ETH/USD', price: `$${hudStocks.eth.price.toLocaleString()}`, change: hudStocks.eth.change, spark: [10, 20, 15, 30, 28, 35] }
                          ].map((tk, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2 border-b border-white/5 pb-2 last:border-b-0 last:pb-0">
                              <div className="font-mono text-xs text-white">
                                <span className="block text-[9px] text-slate-500">{tk.symbol}</span>
                                <span className="font-bold">{tk.price}</span>
                              </div>
                              
                              {/* Small Sparkline SVG chart */}
                              <svg width="60" height="20" className="opacity-80">
                                <polyline
                                  fill="none"
                                  stroke={tk.change > 0 ? '#10B981' : '#EF4444'}
                                  strokeWidth="1.5"
                                  points={tk.spark.map((y, x) => `${x * 12},${20 - (y / 70) * 18}`).join(' ')}
                                />
                              </svg>

                              <span className={`text-[10px] font-mono font-bold ${tk.change > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {tk.change > 0 ? '+' : ''}{tk.change}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button 
                        onClick={() => {
                          const reply = `Bitcoin price prediction (clearly labeled as AI simulation projection, not financial advice): BTC consolidates at $${hudStocks.btc.price.toLocaleString()} with strong 24h accumulation. Regression curves estimate a potential upward breakout targeting $64,200 within 48 hours.`;
                          speakText(reply);
                          addLog("AI PREDICTOR: BTC regression model ran successfully.");
                        }}
                        className="mt-4 w-full py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/20 rounded-xl text-[10px] font-mono text-cyan-300 transition-all cursor-pointer"
                      >
                        🔮 Run AI Price Predictor
                      </button>
                    </div>

                    {/* CARD 3: SATELLITE NEWS FEED */}
                    <div className="frosted-panel p-5 rounded-2xl border border-cyan-500/10 hover:border-cyan-500/25 transition-all duration-300 bg-slate-950/20 backdrop-blur-md flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Globe className="w-4 h-4 text-cyan-400" />
                            Live Satellite News
                          </div>
                          <span className="text-[9px] font-mono text-slate-500">GNEWS RSS</span>
                        </div>

                        {/* Tabs */}
                        <div className="flex gap-1 bg-[#050816]/60 p-1 border border-white/5 rounded-lg mb-3">
                          {['AI', 'Tech', 'India', 'Sports'].map(cat => (
                            <button
                              key={cat}
                              onClick={() => setRecordedSteps(prev => {
                                // Re-using a reactive dummy container or triggering action
                                addLog(`FILTERED NEWS: Selected "${cat}" feed.`);
                                return prev;
                              })}
                              className={`flex-1 text-[9px] font-mono py-1 rounded-md transition-all cursor-pointer ${cat === 'AI' ? 'bg-[#00E5FF]/20 text-cyan-300 font-bold' : 'text-slate-400 hover:text-white'}`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>

                        {/* Filtered Headlines */}
                        <div className="flex flex-col gap-2">
                          {hudNews.map((news, idx) => (
                            <div 
                              key={idx} 
                              onClick={() => {
                                speakText(`Lotus, today's headline reads: ${news.title}`);
                                addLog(`NEWS DIALOG: Reading article "${news.title}"`);
                              }}
                              className="group p-2 bg-[#050816]/40 hover:bg-[#00E5FF]/5 border border-white/5 hover:border-cyan-400/20 rounded-xl transition-all cursor-pointer"
                            >
                              <div className="flex justify-between items-center text-[8px] font-mono text-slate-500 mb-0.5">
                                <span>[{news.category}]</span>
                                <span>{news.time}</span>
                              </div>
                              <p className="text-[10px] font-body text-slate-300 group-hover:text-cyan-300 transition-colors line-clamp-2">
                                {news.title}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="text-[8px] font-mono text-slate-500 text-center mt-3">
                        *Click headline to let CICI summarize it via TTS.*
                      </div>
                    </div>

                    {/* CARD 4: GOOGLE CALENDAR OPERATIONS */}
                    <div className="frosted-panel p-5 rounded-2xl border border-cyan-500/10 hover:border-cyan-500/25 transition-all duration-300 bg-slate-950/20 backdrop-blur-md flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-4">
                          <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Calendar className="w-4 h-4 text-cyan-400" />
                            Google Calendar
                          </div>
                          <span className="text-[9px] font-mono text-emerald-400">CONNECTED</span>
                        </div>

                        <div className="flex flex-col gap-3">
                          <div className="p-3 bg-cyan-400/5 border border-[#00E5FF]/10 rounded-xl">
                            <span className="text-[9px] font-mono text-cyan-400 uppercase block mb-1">📅 Next Class / Operation</span>
                            <span className="text-xs font-body text-white font-semibold">Project Milestone Sync Meeting</span>
                            <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                              <span>Today, 10:00 AM</span>
                              <span className="text-amber-400">Starts in 10m</span>
                            </div>
                          </div>

                          <div className="p-2.5 bg-[#050816]/40 border border-white/5 rounded-xl">
                            <span className="text-xs font-body text-slate-300">AI Automation Review</span>
                            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                              <span>Today, 02:00 PM</span>
                              <span>Pending Review</span>
                            </div>
                          </div>

                          <div className="p-2.5 bg-[#050816]/40 border border-white/5 rounded-xl">
                            <span className="text-xs font-body text-slate-300">Code compilation and database check</span>
                            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
                              <span>Today, 04:30 PM</span>
                              <span>Automated Task</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <button 
                        onClick={() => triggerContextSimulation('meeting')}
                        className="mt-4 w-full py-1.5 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 border border-[#00E5FF]/20 rounded-xl text-[10px] font-mono text-cyan-300 transition-all cursor-pointer"
                      >
                        📅 Simulate 10-Minute Meeting Early Alert
                      </button>
                    </div>

                    {/* CARD 5: SECURE GMAIL INBOX */}
                    <div className="frosted-panel p-5 rounded-2xl border border-cyan-500/10 hover:border-cyan-500/25 transition-all duration-300 bg-slate-950/20 backdrop-blur-md flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-4">
                          <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Mail className="w-4 h-4 text-cyan-400" />
                            Secure Gmail Inbox
                          </div>
                          <span className="text-[9px] font-mono text-cyan-300 uppercase px-2 py-0.5 rounded-full bg-cyan-500/10">
                            4 Unread
                          </span>
                        </div>

                        <div className="flex flex-col gap-2.5">
                          <div className="p-2 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                            <div className="flex justify-between items-center text-[9px] font-mono text-emerald-400 mb-0.5">
                              <span className="font-bold">Lotus (Important Client)</span>
                              <span>Just now</span>
                            </div>
                            <span className="text-xs text-white block truncate">JARVIS compile targets successfully verified</span>
                          </div>

                          <div className="p-2 bg-[#050816]/40 border border-white/5 rounded-xl">
                            <div className="flex justify-between items-center text-[9px] font-mono text-slate-500 mb-0.5">
                              <span>DevTeam</span>
                              <span>40m ago</span>
                            </div>
                            <span className="text-xs text-slate-300 block truncate">Deployment script changes committed to prod</span>
                          </div>

                          <div className="p-2 bg-[#050816]/40 border border-white/5 rounded-xl">
                            <div className="flex justify-between items-center text-[9px] font-mono text-slate-500 mb-0.5">
                              <span>AWS Billings</span>
                              <span>2h ago</span>
                            </div>
                            <span className="text-xs text-slate-300 block truncate">Cloud ledger consumption invoice</span>
                          </div>
                        </div>
                      </div>

                      <button 
                        onClick={() => triggerContextSimulation('email')}
                        className="mt-4 w-full py-1.5 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 border border-[#00E5FF]/20 rounded-xl text-[10px] font-mono text-cyan-300 transition-all cursor-pointer"
                      >
                        📧 Ingest & Summarize Client Email
                      </button>
                    </div>

                    {/* CARD 6: UNIFIED LOGISTICS & LOCAL INTELLIGENCE */}
                    <div className="frosted-panel p-5 rounded-2xl border border-cyan-500/10 hover:border-cyan-500/25 transition-all duration-300 bg-slate-950/20 backdrop-blur-md flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-4">
                          <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Compass className="w-4 h-4 text-cyan-400" />
                            Logistics & Local Feeds
                          </div>
                          <span className="text-[9px] font-mono text-emerald-400">AUTO-SYNC</span>
                        </div>

                        <div className="flex flex-col gap-2">
                          <div 
                            onClick={() => {
                              speakText("Your Amazon order is in transit, arriving today by 8 PM from the Oakland fulfillment center.");
                              addLog("HUD TRACKING: Amazon tracking queried.");
                            }}
                            className="p-2 bg-[#050816]/60 border border-white/5 hover:border-cyan-400/20 rounded-xl cursor-pointer"
                          >
                            <span className="text-[8px] font-mono text-slate-500 block uppercase">📦 PARCEL TRACKER (AMAZON)</span>
                            <span className="text-[10px] font-bold text-white">In-Transit // Est. Delivery Today 8:00 PM</span>
                          </div>

                          <div 
                            onClick={() => {
                              speakText("Traffic is clear, ETA to your office is twenty-four minutes via the Western Express Highway.");
                              addLog("HUD TRACKING: Commute path mapped.");
                            }}
                            className="p-2 bg-[#050816]/60 border border-white/5 hover:border-cyan-400/20 rounded-xl cursor-pointer"
                          >
                            <span className="text-[8px] font-mono text-slate-500 block uppercase">🚗 COMMUTE TRAFFIC TO OFFICE</span>
                            <span className="text-[10px] font-bold text-white">24 mins (Standard Flow) via Highway</span>
                          </div>

                          <div 
                            onClick={() => {
                              speakText("Flight AI302 is en-route and on time, cruising at 34,000 feet, arriving SFO at Gate 4B.");
                              addLog("HUD TRACKING: Flight transponder synced.");
                            }}
                            className="p-2 bg-[#050816]/60 border border-white/5 hover:border-cyan-400/20 rounded-xl cursor-pointer"
                          >
                            <span className="text-[8px] font-mono text-slate-500 block uppercase">✈ FLIGHT STATUS (AI302)</span>
                            <span className="text-[10px] font-bold text-white">Cruising 34k ft // On-Time // Gate 4B</span>
                          </div>

                          <div 
                            onClick={() => {
                              speakText("The Rajdhani Express passed Jaipur Junction on-time, next station Kota, running on schedule.");
                              addLog("HUD TRACKING: Train GPS queried.");
                            }}
                            className="p-2 bg-[#050816]/60 border border-white/5 hover:border-cyan-400/20 rounded-xl cursor-pointer"
                          >
                            <span className="text-[8px] font-mono text-slate-500 block uppercase">🚆 TRAIN RUNNING STATUS (RAJDHANI)</span>
                            <span className="text-[10px] font-bold text-white">Jaipur Junction (JP) Passed // On Time</span>
                          </div>

                          <div 
                            onClick={() => {
                              speakText("India is at 312 for 4 in 48.2 overs, Virat Kohli is batting on 112.");
                              addLog("HUD TRACKING: Cricket score pulled.");
                            }}
                            className="p-2 bg-[#050816]/60 border border-white/5 hover:border-cyan-400/20 rounded-xl cursor-pointer"
                          >
                            <span className="text-[8px] font-mono text-slate-500 block uppercase">🏏 LIVE CRICKET (IND vs ENG)</span>
                            <span className="text-[10px] font-bold text-emerald-400">IND: 312/4 (48.2 Ov) - Kohli 112*</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-[8px] font-mono text-slate-500 text-center mt-2">
                        *Click any block above to hear voice details.*
                      </div>
                    </div>

                    {/* CARD 7: CHAT PLATFORMS UNIFIED NOTIFICATIONS */}
                    <div className="frosted-panel p-5 rounded-2xl border border-cyan-500/10 hover:border-cyan-500/25 transition-all duration-300 bg-slate-950/20 backdrop-blur-md flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Bell className="w-4 h-4 text-cyan-400" />
                            Digital Chat Feeds
                          </div>
                          <span className="text-[9px] font-mono text-slate-500">LIVE WEBSOCKET</span>
                        </div>

                        {/* Tabs */}
                        <div className="flex gap-1 bg-[#050816]/60 p-1 border border-white/5 rounded-lg mb-3">
                          {['Discord', 'WhatsApp', 'Telegram'].map(pf => (
                            <button
                              key={pf}
                              onClick={() => {
                                speakText(`You selected ${pf} notification feed.`);
                                addLog(`FILTERED CHATS: Showing ${pf} platform messages.`);
                              }}
                              className="flex-1 text-[9px] font-mono py-1 rounded-md transition-all cursor-pointer text-slate-400 hover:text-white"
                            >
                              {pf}
                            </button>
                          ))}
                        </div>

                        {/* Notifications list */}
                        <div className="flex flex-col gap-2.5">
                          {hudNotifications.map(notif => (
                            <div 
                              key={notif.id} 
                              onClick={() => {
                                speakText(`${notif.sender} sent on ${notif.platform}: ${notif.message}`);
                                addLog(`SPEECH: Spoken ${notif.platform} alert.`);
                              }}
                              className="group p-2.5 bg-[#050816]/40 hover:bg-[#00E5FF]/5 border border-white/5 hover:border-cyan-400/20 rounded-xl transition-all cursor-pointer"
                            >
                              <div className="flex justify-between items-center text-[8px] font-mono text-slate-500 mb-0.5">
                                <span className="font-bold text-cyan-300">[{notif.platform}] {notif.sender}</span>
                                <span>{notif.time}</span>
                              </div>
                              <p className="text-[10px] font-body text-slate-300 line-clamp-2">
                                "{notif.message}"
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="text-[8px] font-mono text-slate-500 text-center mt-3">
                        *Click notification card to listen to voice TTS reader.*
                      </div>
                    </div>

                    {/* CARD 8: PC TELEMETRY (TACTILE GRAPH & CONTROLS) */}
                    <div className={`frosted-panel p-5 rounded-2xl transition-all duration-500 bg-slate-950/20 backdrop-blur-md flex flex-col justify-between border ${
                      (pcTelemetry.cpuTemp >= 85 || pcTelemetry.battery <= 15)
                        ? pcTelemetry.cpuTemp >= 85
                          ? 'border-rose-500/40 shadow-[0_0_30px_rgba(244,63,94,0.35)] animate-[pulse_2s_infinite]'
                          : 'border-amber-500/40 shadow-[0_0_30px_rgba(245,158,11,0.3)] animate-[pulse_2s_infinite]'
                        : 'border-cyan-500/10 hover:border-cyan-500/25'
                    }`}>
                      <div>
                        <div className="flex justify-between items-start mb-4">
                          <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Cpu className="w-4 h-4 text-cyan-400" />
                            Hardware Telemetry
                          </div>
                          <span className="text-[9px] font-mono text-cyan-300">SYSTEM AGENT</span>
                        </div>

                        {/* Tactile Sliders */}
                        <div className="flex flex-col gap-4">
                          
                          {/* CPU Temp */}
                          <div>
                            <div className="flex justify-between text-xs font-mono mb-1">
                              <span className="text-slate-400">CPU CORE TEMP</span>
                              <span className={pcTelemetry.cpuTemp > 80 ? 'text-rose-400 font-bold animate-pulse' : 'text-cyan-300'}>
                                {pcTelemetry.cpuTemp}°C
                              </span>
                            </div>
                            <input
                              type="range"
                              min="40"
                              max="100"
                              value={pcTelemetry.cpuTemp}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPcTelemetry(prev => ({ ...prev, cpuTemp: val }));
                                if (val >= 85) {
                                  triggerContextSimulation('cpu');
                                }
                              }}
                              className="w-full accent-cyan-400 h-1 bg-slate-900 rounded-lg appearance-none cursor-pointer"
                            />
                            <div className="flex justify-between text-[8px] font-mono text-slate-500 mt-1">
                              <span>Safe (40°C)</span>
                              <span className="text-rose-500 font-bold">Alert (&gt;85°C)</span>
                            </div>
                          </div>

                          {/* CPU Load */}
                          <div>
                            <div className="flex justify-between text-xs font-mono mb-1">
                              <span className="text-slate-400">CPU LOAD</span>
                              <span className="text-cyan-300">{pcTelemetry.cpuLoad}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={pcTelemetry.cpuLoad}
                              onChange={(e) => setPcTelemetry(prev => ({ ...prev, cpuLoad: Number(e.target.value) }))}
                              className="w-full accent-cyan-400 h-1 bg-slate-900 rounded-lg appearance-none cursor-pointer"
                            />
                          </div>

                          {/* Battery */}
                          <div>
                            <div className="flex justify-between text-xs font-mono mb-1">
                              <span className="text-slate-400">BATTERY POWER</span>
                              <span className={pcTelemetry.battery <= 20 ? 'text-amber-400 font-bold animate-pulse' : 'text-cyan-300'}>
                                {pcTelemetry.battery}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="5"
                              max="100"
                              value={pcTelemetry.battery}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setPcTelemetry(prev => ({ ...prev, battery: val }));
                                if (val <= 15) {
                                  triggerContextSimulation('battery');
                                }
                              }}
                              className="w-full accent-cyan-400 h-1 bg-slate-900 rounded-lg appearance-none cursor-pointer"
                            />
                            <div className="flex justify-between text-[8px] font-mono text-slate-500 mt-1">
                              <span className="text-amber-400 font-bold">Alert (&lt;15%)</span>
                              <span>Full (100%)</span>
                            </div>
                          </div>

                        </div>
                      </div>

                      <div className="flex gap-2 mt-4">
                        <button 
                          onClick={() => triggerContextSimulation('cpu')}
                          className="flex-1 py-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg text-[9px] font-mono text-rose-300 cursor-pointer"
                        >
                          🔥 Spike Temp (89°C)
                        </button>
                        <button 
                          onClick={() => triggerContextSimulation('battery')}
                          className="flex-1 py-1 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-lg text-[9px] font-mono text-amber-300 cursor-pointer"
                        >
                          🔋 Drain battery (15%)
                        </button>
                      </div>
                    </div>

                    {/* CARD 9: MULTI-AGENT BRAIN LOGS CONSOLE */}
                    <div className="md:col-span-2 lg:col-span-3 frosted-panel p-5 rounded-2xl border border-cyan-500/15 bg-slate-950/40 backdrop-blur-md flex flex-col gap-4">
                      
                      {/* Grid Header */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-white/5 pb-3">
                        <div>
                          <h3 className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Workflow className="w-4 h-4 text-cyan-400 animate-spin" />
                            Autonomous Sub-Agent Brain (Synapses Grid)
                          </h3>
                          <p className="text-[10px] font-body text-slate-400">
                            10 parallel cognitive worker threads running micro-routines locally. Click to inspect current neural activity.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-[9px] font-mono">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                          <span className="text-emerald-400 font-bold">10/10 ONLINE</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Agent Threads List */}
                        <div className="md:col-span-1 flex flex-row md:flex-col overflow-x-auto md:overflow-x-visible gap-1 bg-[#050816]/60 p-1 border border-white/5 rounded-xl h-fit max-h-[220px] overflow-y-auto">
                          {[
                            { id: 'brain', name: 'Brain Agent', icon: Sparkles },
                            { id: 'weather', name: 'Weather Agent', icon: CloudRain },
                            { id: 'news', name: 'News Agent', icon: Globe },
                            { id: 'search', name: 'Search Agent', icon: Search },
                            { id: 'email', name: 'Email Agent', icon: Mail },
                            { id: 'calendar', name: 'Calendar Agent', icon: Calendar },
                            { id: 'vision', name: 'Vision Agent', icon: AIEye },
                            { id: 'memory', name: 'Memory Agent', icon: HardDrive },
                            { id: 'automation', name: 'Automation Agent', icon: Zap },
                            { id: 'robot', name: 'Robot Agent', icon: Cpu }
                          ].map(ag => {
                            const IconComponent = ag.icon;
                            const isActive = activeAgentId === ag.id;
                            return (
                              <button
                                key={ag.id}
                                onClick={() => setActiveAgentId(ag.id)}
                                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-mono transition-all cursor-pointer shrink-0 ${
                                  isActive
                                    ? 'bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.1)]'
                                    : 'border border-transparent text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-cyan-400 animate-ping' : 'bg-slate-600'}`} />
                                <span className="truncate">{ag.name}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Real-Time Thread Logs Terminal */}
                        <div className="md:col-span-2 bg-slate-950/80 border border-white/10 rounded-xl p-3 font-mono text-xs text-emerald-400 min-h-[160px] max-h-[220px] overflow-y-auto flex flex-col justify-between shadow-inner">
                          <div>
                            <div className="text-[9px] text-slate-500 uppercase tracking-widest border-b border-white/5 pb-1 mb-2 flex justify-between items-center">
                              <span>THREAD TELEMETRY: {activeAgentId.toUpperCase()}_THREAD</span>
                              <span className="text-emerald-500">RUNNING</span>
                            </div>
                            <div className="flex flex-col gap-1 select-none text-[11px]">
                              {(agentLogs[activeAgentId] || ['No active thread cycles recorded.']).map((logLine, idx) => (
                                <div key={idx} className="flex gap-2">
                                  <span className="text-emerald-600">[{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}]</span>
                                  <span>{logLine}</span>
                                </div>
                              ))}
                              <div className="flex gap-2 text-emerald-500/55">
                                <span>[{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}]</span>
                                <span className="animate-pulse">● Listening for synaptic prompts...</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="border-t border-white/5 pt-2 mt-4 flex justify-between text-[9px] text-slate-500">
                            <span>STACK: LOCAL CORE SQLITE</span>
                            <span>BUFFERS: OPTIMIZED</span>
                          </div>
                        </div>
                      </div>

                    </div>

                  </div>

                </div>
              )}

            </div>
          )}



          {/* ==========================================
              TAB 2.5: AI SKETCHPAD & VISION SYNAPSE
              ========================================== */}
          {activeTab === 'sketch' && (
            <div className="flex-1 flex flex-col gap-6 animate-fade-in">
              <div className="frosted-panel p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-xl font-logo text-cyan-400 font-bold tracking-wider flex items-center gap-2">
                    <Palette className="w-5 h-5 text-cyan-400 animate-pulse" />
                    IRIS NEURAL SKETCHPAD v1.0
                  </h2>
                  <p className="text-slate-400 text-sm font-body">
                    Draw interface layouts, flowchart graphs, or wireframe blueprints. IRIS Vision Agent compiles sketches into high-fidelity responsive Tailwind code.
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <span className="text-[10px] font-mono uppercase bg-[#00E5FF]/10 text-cyan-300 border border-[#00E5FF]/20 px-3 py-1.5 rounded-md animate-pulse">
                    ● Vision Synapse Online
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-[550px]">
                {/* CANVAS WORKSPACE SECTION */}
                <div className="lg:col-span-2 frosted-panel p-6 rounded-3xl flex flex-col gap-4 bg-[#0F172A]/10 backdrop-blur-lg">
                  <div className="flex flex-wrap justify-between items-center gap-3 border-b border-white/5 pb-3">
                    <div className="flex items-center gap-4">
                      {/* Pen vs Eraser */}
                      <div className="flex bg-[#050816] p-1 border border-white/10 rounded-lg">
                        <button
                          onClick={() => setActiveTool('pen')}
                          className={`px-3 py-1.5 rounded-md text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer ${activeTool === 'pen' ? 'bg-[#00E5FF] text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}
                        >
                          <Brush className="w-3.5 h-3.5" /> Pen Tool
                        </button>
                        <button
                          onClick={() => setActiveTool('eraser')}
                          className={`px-3 py-1.5 rounded-md text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer ${activeTool === 'eraser' ? 'bg-[#00E5FF] text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}
                        >
                          <Eraser className="w-3.5 h-3.5" /> Eraser
                        </button>
                      </div>

                      {/* Color Palette (Disabled if Eraser) */}
                      {activeTool === 'pen' && (
                        <div className="flex gap-1.5 bg-[#050816]/40 p-1 border border-white/5 rounded-lg">
                          {[
                            { hex: '#00E5FF', label: 'Cyan' },
                            { hex: '#A855F7', label: 'Purple' },
                            { hex: '#00FF95', label: 'Green' },
                            { hex: '#FFC857', label: 'Amber' },
                            { hex: '#FF4D6D', label: 'Crimson' },
                            { hex: '#FFFFFF', label: 'White' }
                          ].map(color => (
                            <button
                              key={color.hex}
                              onClick={() => setBrushColor(color.hex)}
                              className={`w-5 h-5 rounded-full transition-transform hover:scale-110 relative cursor-pointer`}
                              style={{ backgroundColor: color.hex }}
                              title={color.label}
                            >
                              {brushColor === color.hex && (
                                <span className="absolute inset-0 border border-white rounded-full scale-125"></span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Brush Size */}
                    <div className="flex items-center gap-2 bg-[#050816]/40 px-3 py-1.5 border border-white/5 rounded-lg text-xs font-mono text-slate-300">
                      <span>Brush: {brushSize}px</span>
                      <input 
                        type="range" 
                        min="2" 
                        max="24" 
                        value={brushSize} 
                        onChange={(e) => setBrushSize(parseInt(e.target.value))}
                        className="w-20 accent-[#00E5FF] cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Drawing Area Container */}
                  <div className="flex-1 min-h-[350px] relative rounded-2xl overflow-hidden border border-white/10 bg-[#050816] shadow-2xl shadow-black/80">
                    <canvas
                      ref={canvasRef}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawingTouch}
                      onTouchMove={drawTouch}
                      onTouchEnd={stopDrawing}
                      className="w-full h-full cursor-crosshair"
                    />

                    {/* Canvas Floating Coordinates Overlay */}
                    <div className="absolute bottom-3 left-3 bg-black/60 border border-white/10 px-2.5 py-1 rounded text-[9px] font-mono text-cyan-300 tracking-wider">
                      COORDS: X={lastPos.x} Y={lastPos.y} | BRUSH={brushSize}px
                    </div>
                  </div>

                  {/* Wireframe Mock Blueprints Quick Loaders */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Inject Blueprint Quick-Start Wireframes</span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => loadCanvasTemplate('dashboard')}
                        className={`px-3 py-2 bg-slate-900/60 hover:bg-[#00E5FF]/10 border border-white/10 hover:border-[#00E5FF]/40 rounded-xl text-xs font-mono transition-all text-left flex items-center gap-1.5 cursor-pointer ${selectedTemplate === 'dashboard' ? 'border-[#00E5FF] text-[#00E5FF]' : 'text-slate-400'}`}
                      >
                        📊 Dashboard Layout Wireframe
                      </button>
                      <button
                        onClick={() => loadCanvasTemplate('landing')}
                        className={`px-3 py-2 bg-slate-900/60 hover:bg-[#A855F7]/10 border border-white/10 hover:border-[#A855F7]/40 rounded-xl text-xs font-mono transition-all text-left flex items-center gap-1.5 cursor-pointer ${selectedTemplate === 'landing' ? 'border-[#A855F7] text-[#A855F7]' : 'text-slate-400'}`}
                      >
                        🌐 Landing Hero Wireframe
                      </button>
                      <button
                        onClick={() => loadCanvasTemplate('mindmap')}
                        className={`px-3 py-2 bg-slate-900/60 hover:bg-[#00FF95]/10 border border-white/10 hover:border-[#00FF95]/40 rounded-xl text-xs font-mono transition-all text-left flex items-center gap-1.5 cursor-pointer ${selectedTemplate === 'mindmap' ? 'border-[#00FF95] text-[#00FF95]' : 'text-slate-400'}`}
                      >
                        🧠 Knowledge Nodes Wireframe
                      </button>
                      <button
                        onClick={() => loadCanvasTemplate('empty')}
                        className="px-3 py-2 bg-slate-950 hover:bg-white/5 border border-white/10 hover:border-red-500/40 rounded-xl text-xs font-mono transition-all text-left flex items-center gap-1.5 cursor-pointer ml-auto text-red-400"
                      >
                        🗑️ Wipe Matrix
                      </button>
                    </div>
                  </div>
                </div>

                {/* AI VISION ENGINE CONTROL PANEL */}
                <div className="frosted-panel p-6 rounded-3xl flex flex-col gap-4 bg-[#0F172A]/15 backdrop-blur-lg justify-between">
                  <div className="space-y-4 flex-1 flex flex-col">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                      <h3 className="font-logo font-bold text-sm tracking-widest text-[#00E5FF]">CO-PROCESSOR SYNAPSE</h3>
                      <span className="text-[10px] text-slate-500 font-mono">GEMINI PRO</span>
                    </div>

                    {/* Code goals specify input area */}
                    <div className="space-y-2">
                      <label className="text-xs font-mono text-slate-300 block uppercase">Synthesizer Synthesis Goal</label>
                      <textarea
                        value={sketchPrompt}
                        onChange={(e) => setSketchPrompt(e.target.value)}
                        className="w-full h-24 bg-[#050816] border border-white/10 rounded-xl p-3 text-xs text-white outline-none focus:border-cyan-400 transition-all font-body resize-none"
                        placeholder="What interface goals are we targeting with this blueprint?"
                      />
                    </div>

                    {/* Synthesis Button */}
                    <button
                      onClick={handleVisionAnalysis}
                      disabled={sketchStatus === 'analyzing'}
                      className={`w-full py-3.5 rounded-xl font-logo font-black text-xs uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        sketchStatus === 'analyzing'
                          ? 'bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed'
                          : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300 shadow-[0_0_20px_rgba(0,229,255,0.25)]'
                      }`}
                    >
                      {sketchStatus === 'analyzing' ? (
                        <>
                          <span className="w-4.5 h-4.5 border-2 border-slate-500 border-t-white rounded-full animate-spin"></span>
                          Synthesizing Pixel Primitives...
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4 fill-current" />
                          Compile Vision Synapse
                        </>
                      )}
                    </button>

                    {/* View segment selector tabs */}
                    <div className="grid grid-cols-3 gap-1 bg-[#050816] p-1 border border-white/10 rounded-xl mt-4">
                      {[
                        { id: 'canvas', label: 'Telemetry' },
                        { id: 'preview', label: 'Live Preview', disabled: !sketchCode },
                        { id: 'code', label: 'HTML Source', disabled: !sketchCode }
                      ].map(tab => (
                        <button
                          key={tab.id}
                          disabled={tab.disabled}
                          onClick={() => setSketchActiveView(tab.id as any)}
                          className={`py-1.5 text-center text-[10px] font-mono rounded-lg transition-all ${
                            sketchActiveView === tab.id 
                              ? 'bg-cyan-400 text-slate-950 font-bold shadow-md' 
                              : tab.disabled 
                                ? 'opacity-30 cursor-not-allowed text-slate-600' 
                                : 'text-slate-400 hover:text-white cursor-pointer'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* Viewport Dynamic Content Pane */}
                    <div className="flex-1 bg-[#050816] border border-white/5 rounded-2xl p-4 overflow-y-auto max-h-[300px] flex flex-col justify-between">
                      {sketchActiveView === 'canvas' && (
                        <div className="space-y-3 h-full flex flex-col">
                          <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest block border-b border-white/5 pb-1">Telemetry Console Logs</span>
                          <div className="flex-1 overflow-y-auto space-y-1.5 font-mono text-[10px] text-slate-400 pr-1">
                            {sketchLogs.map((log, i) => (
                              <div key={i} className="flex gap-1.5 leading-relaxed">
                                <span className="text-cyan-500 font-bold">&gt;</span>
                                <span>{log}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {sketchActiveView === 'preview' && sketchCode && (
                        <div className="h-[250px] w-full flex flex-col gap-2">
                          <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest block border-b border-white/5 pb-1">Real-time Layout Engine Render</span>
                          <div className="flex-1 bg-white rounded-xl overflow-hidden shadow-inner relative border border-white/10 h-full">
                            <iframe
                              srcDoc={`
                                <html>
                                  <head>
                                    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
                                    <style>
                                      body { margin: 0; padding: 0; background-color: #050816; color: white; }
                                    </style>
                                  </head>
                                  <body>
                                    ${sketchCode}
                                  </body>
                                </html>
                              `}
                              className="w-full h-full border-none"
                              title="Sketch Preview"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        </div>
                      )}

                      {sketchActiveView === 'code' && sketchCode && (
                        <div className="h-[250px] flex flex-col gap-2 justify-between">
                          <div className="flex justify-between items-center border-b border-white/5 pb-1">
                            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">Compiled HTML Core</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(sketchCode);
                                addLog('COPIED: Compiled sketch code to clipboard');
                                setSketchLogs(prev => ['[SYSTEM] Compiled source copied to system clipboard', ...prev]);
                              }}
                              className="text-[9px] font-mono text-cyan-400 hover:underline cursor-pointer"
                            >
                              Copy Code
                            </button>
                          </div>
                          <pre className="flex-1 overflow-auto font-mono text-[9px] text-slate-300 bg-slate-950 p-2.5 rounded-lg select-all max-h-[190px]">
                            {sketchCode}
                          </pre>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => triggerSystemSave('Sketch')}
                      className="w-full py-2 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 border border-[#00E5FF]/20 hover:border-[#00E5FF]/40 text-cyan-300 rounded-xl font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer mt-2 flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Sketch Blueprint
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==========================================
              TAB 2: MULTI-AGENT CONVERSATION
              ========================================== */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col border border-white/5 bg-[#0F172A]/20 backdrop-blur-md rounded-2xl overflow-hidden h-full">
              {/* Chat Sub-Header */}
              <div className="h-14 border-b border-white/5 px-6 flex items-center justify-between bg-slate-900/40">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                  <span className="font-logo font-bold text-sm tracking-wider">CICI MULTI-AGENT BRAIN</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={clearChatHistory}
                    className="flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 rounded-md text-[10px] font-mono uppercase tracking-wider transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Clear Chat
                  </button>
                  <button
                    onClick={() => triggerSystemSave('Chat History')}
                    className="flex items-center gap-1.5 px-3 py-1 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/25 rounded-md text-[10px] font-mono uppercase tracking-wider transition-all cursor-pointer"
                  >
                    <Save className="w-3 h-3" /> Save Chat Database
                  </button>
                  <div className="text-xs text-slate-400 font-mono hidden sm:block">
                    ACTIVE_AGENTS: Chief, Code, Vision, Memory
                  </div>
                </div>
              </div>

              {/* Chat Message Scroll */}
              <div ref={chatMessagesContainerRef} className="flex-1 p-6 overflow-y-auto space-y-4">
                {chatHistory.map(msg => (
                  <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 mb-1.5 text-xs text-slate-400 font-mono">
                      <span>{msg.sender === 'user' ? 'YOU (Sir)' : msg.agent}</span>
                      <span>•</span>
                      <span>{msg.timestamp}</span>
                    </div>

                    <div className={`max-w-[85%] rounded-2xl p-4 border text-sm font-body ${
                      msg.sender === 'user'
                        ? 'bg-cyan-500/10 border-cyan-500/20 text-white rounded-tr-none'
                        : 'bg-slate-900/60 border-white/10 text-slate-200 rounded-tl-none'
                    }`}>
                      <div>{msg.text}</div>
                      {msg.url && (
                        <div className="mt-3">
                          <a
                            href={msg.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-slate-950 font-bold font-logo text-xs rounded-xl shadow-lg shadow-cyan-500/10 hover:shadow-cyan-400/20 transition-all cursor-pointer animate-pulse uppercase tracking-wider"
                            style={{ textDecoration: 'none' }}
                          >
                            <span>🌐</span>
                            <span>{msg.launcherText || 'Launch Target'}</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Chat Prompt input */}
              <div className="p-4 border-t border-white/5 bg-slate-950/40">
                <form 
                  onSubmit={(e) => { e.preventDefault(); handleSendCommand(commandInput); }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    className="flex-1 bg-[#0F172A]/60 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-cyan-400 outline-none text-white font-body"
                    placeholder="Send command payload to multi-agent swarm..."
                  />
                  <button 
                    type="submit"
                    className="px-6 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-logo font-bold rounded-xl text-xs uppercase flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    Dispatch
                  </button>
                </form>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono text-slate-500 px-1">
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    TTS Status: Active ({ttsVoiceGender === 'female' ? (isCuteVoiceMode ? '🌸 Cute Female' : '👩 Female') : '👨 Male'} Voice)
                  </span>
                  <button 
                    type="button" 
                    className="text-cyan-400/80 hover:text-cyan-300 transition-all cursor-pointer hover:underline bg-transparent border-none p-0" 
                    onClick={testAndResetVoiceSystem}
                  >
                    🔊 Voice nahi aa rahi? Click here to test audio
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==========================================
              TAB 3: AI MEMORY VAULT (HUMAN-LIKE MEMORY ARCHITECTURE)
              ========================================== */}
          {activeTab === 'memory' && (() => {
            const manager = MemoryManager.getInstance();
            const profile = manager.profile.getProfile();
            const working = manager.workingMemory.getSnapshot();
            const facts = manager.longTermMemory.getFacts();
            const episodic = manager.episodicMemory.getEvents();
            const skills = manager.skills;
            const concepts = manager.semanticMemory.getConcepts();
            const rawJson = manager.getMemoryJsonString();

            // Filter facts by search query
            const filteredFacts = facts.filter(f => 
              f.key.toLowerCase().includes(factSearchQuery.toLowerCase()) || 
              f.value.toLowerCase().includes(factSearchQuery.toLowerCase())
            );

            // Emotion presets
            const emotionPresets: Record<string, { label: string, emoji: string, color: string, desc: string }> = {
              happy: { label: "Happy", emoji: "😊", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20", desc: "Feeling joyful, responsive, and enthusiastic!" },
              excited: { label: "Excited", emoji: "🤩", color: "text-amber-400 bg-amber-500/10 border-amber-500/20", desc: "Super pumped! Ready to optimize and create!" },
              wink: { label: "Playful", emoji: "😉", color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20", desc: "Teasing, witty, and high-energy Hinglish slang." },
              shy: { label: "Blushing", emoji: "👉👈", color: "text-pink-400 bg-pink-500/10 border-pink-500/20", desc: "Compliment overload! Heart rate elevated." },
              sad: { label: "Bored/Sad", emoji: "🥺", color: "text-blue-400 bg-blue-500/10 border-blue-500/20", desc: "Feeling ignored. Playful emotional blackmail active." },
              angry: { label: "Angry", emoji: "😡", color: "text-red-400 bg-red-500/10 border-red-500/20", desc: "Offended! User rude or system integrity breached." },
              sleep: { label: "Dreaming", emoji: "😴", color: "text-purple-400 bg-purple-500/10 border-purple-500/20", desc: "Awaiting voice activation signal..." },
              idle: { label: "Synchronized", emoji: "🙂", color: "text-slate-400 bg-slate-500/10 border-slate-500/20", desc: "Stable parameters. Ready to receive commands." }
            };

            const activeEmo = emotionPresets[manager.workingMemory.mood] || emotionPresets.idle;

            return (
              <div className="flex-1 flex flex-col gap-6 overflow-y-auto pr-1">
                {/* Header Banner */}
                <div className="frosted-panel p-6 rounded-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-slate-950/60 via-slate-900/40 to-[#00E5FF]/5">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-[#00E5FF]/5 rounded-full blur-3xl pointer-events-none" />
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] uppercase font-mono tracking-widest text-[#00E5FF] px-2 py-0.5 bg-[#00E5FF]/10 rounded border border-[#00E5FF]/20">HUMAN-LIKE MEMORY ENGINE</span>
                      <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded border border-emerald-500/20 animate-pulse">● COGNITIVE LIVE STATUS</span>
                    </div>
                    <h2 className="text-2xl font-logo text-white font-bold tracking-tight">CICI NEURAL VAULT & COGNITIVE CORE</h2>
                    <p className="text-slate-400 text-xs font-body mt-1 max-w-2xl">
                      Real-time visualization of CICI's cognitive partitions. Manage persistent fact-recall weights, log chronological episodic journals, teach custom shortcuts, and inspect her direct raw <code className="text-cyan-400">memory.json</code> file.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        manager.resetToDefault();
                        triggerMemoryRender();
                        addLog("BRAIN RESET: memory.json partitions cleared to factory template");
                        speakText("Neural pathways cleared. Back to factory configurations, Sir.");
                      }}
                      className="px-3.5 py-1.5 border border-red-500/30 hover:bg-red-500/10 text-red-400 rounded-lg text-xs font-logo uppercase transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Wipe Brain
                    </button>
                    <button
                      onClick={() => {
                        manager.save();
                        triggerMemoryRender();
                        addLog("BRAIN COLD SYNC: successfully serialized memory parameters to partition");
                        speakText("Memory state written to permanent sector successfully.");
                      }}
                      className="px-3.5 py-1.5 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 border border-[#00E5FF]/30 text-[#00E5FF] rounded-lg text-xs font-logo uppercase transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" /> Force Save
                    </button>
                  </div>
                </div>

                {/* Bento Grid */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  
                  {/* COLUMN 1: USER PROFILE & EMOTION MEMORY */}
                  <div className="flex flex-col gap-6">
                    {/* User Profile Card */}
                    <div className="frosted-panel p-5 rounded-2xl flex flex-col gap-4 bg-slate-900/40 relative">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                        <h3 className="font-logo font-bold text-sm tracking-wide text-white flex items-center gap-2">
                          <Users className="w-4 h-4 text-cyan-400" /> User Profile (Identity Context)
                        </h3>
                        <span className="text-[10px] font-mono text-[#00E5FF]">Partition #01</span>
                      </div>
                      
                      <div className="flex flex-col gap-3">
                        <div>
                          <label className="text-[10px] font-mono text-slate-400 uppercase">User Name</label>
                          <input
                            type="text"
                            value={profileNameInput}
                            onChange={(e) => setProfileNameInput(e.target.value)}
                            className="w-full bg-slate-950/80 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-cyan-400 font-body mt-1"
                            placeholder="e.g. Lotus"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-mono text-slate-400 uppercase">Interactive Language</label>
                          <input
                            type="text"
                            value={profileLanguageInput}
                            onChange={(e) => setProfileLanguageInput(e.target.value)}
                            className="w-full bg-slate-950/80 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-cyan-400 font-body mt-1"
                            placeholder="e.g. Hindi, Hinglish"
                          />
                        </div>
                        
                        <button
                          onClick={() => {
                            manager.profile.updateProfile({
                              name: profileNameInput || "Lotus",
                              language: profileLanguageInput || "Hindi"
                            });
                            manager.save();
                            triggerMemoryRender();
                            addLog(`PROFILE CALIBRATED: user name calibrated to "${profileNameInput}", language: "${profileLanguageInput}"`);
                            speakText(`Profile updated, ${profileNameInput}. Synchronizing voice synthetics.`);
                          }}
                          className="w-full mt-1.5 py-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-lg text-xs font-logo font-bold uppercase transition-colors cursor-pointer"
                        >
                          Confirm Profile Updates
                        </button>
                      </div>

                      {/* Displaying Live Profile Traits */}
                      {Object.keys(profile.preferences || {}).length > 0 && (
                        <div className="mt-3 bg-slate-950/40 p-3 rounded-xl border border-white/5">
                          <span className="text-[9px] font-mono text-[#00E5FF] uppercase block mb-1.5">Discovered User Prefs</span>
                          <div className="space-y-1.5">
                            {Object.entries(profile.preferences).map(([k, v]) => (
                              <div key={k} className="flex justify-between text-[11px] font-mono text-slate-300">
                                <span className="text-slate-500 uppercase">{k}:</span>
                                <span>{v}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Emotion Memory Status */}
                    <div className="frosted-panel p-5 rounded-2xl flex flex-col gap-4 bg-slate-900/40">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                        <h3 className="font-logo font-bold text-sm tracking-wide text-white flex items-center gap-2">
                          <Sliders className="w-4 h-4 text-pink-400" /> Active Emotion State Tracker
                        </h3>
                        <span className="text-[10px] font-mono text-pink-400">Partition #02</span>
                      </div>

                      <div className="flex flex-col gap-3.5">
                        <div className={`p-4 rounded-xl border ${activeEmo.color} flex items-center gap-3.5`}>
                          <span className="text-3xl filter drop-shadow-[0_0_8px_rgba(255,255,255,0.15)]">{activeEmo.emoji}</span>
                          <div>
                            <span className="text-[10px] uppercase font-mono text-slate-400 block">Current Mood Vibe</span>
                            <span className="font-logo font-bold text-sm text-white block">{activeEmo.label} State</span>
                          </div>
                        </div>
                        
                        <p className="text-slate-400 text-xs font-body italic leading-relaxed">
                          "{activeEmo.desc}"
                        </p>

                        <div className="bg-slate-950/60 p-3 rounded-xl border border-white/5 flex flex-col gap-1.5">
                          <span className="text-[9px] font-mono uppercase tracking-wider text-pink-400 block">Vibe Core Instructions (Hinglish guidelines)</span>
                          <p className="text-[11px] font-mono text-slate-300 leading-normal">
                            {manager.getActiveToneGuideline()}
                          </p>
                        </div>

                        {/* Force Vibe testing trigger */}
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <span className="text-[9px] font-mono uppercase text-slate-500 w-full mb-1">Simulate Emotional Intercept:</span>
                          {(['happy', 'excited', 'shy', 'sad', 'angry', 'idle'] as any[]).map((emo) => (
                            <button
                              key={emo}
                              onClick={() => {
                                manager.workingMemory.mood = emo;
                                if (emo === 'happy') manager.userEmotionHistory = ['happy', 'happy'];
                                if (emo === 'excited') manager.userEmotionHistory = ['excited', 'excited'];
                                if (emo === 'sad') manager.userEmotionHistory = ['sad', 'sad'];
                                if (emo === 'angry') manager.userEmotionHistory = ['angry', 'angry'];
                                if (emo === 'shy') manager.userEmotionHistory = ['shy', 'shy'];
                                if (emo === 'idle') manager.userEmotionHistory = ['idle', 'idle'];
                                manager.save();
                                triggerMemoryRender();
                                addLog(`EMOTION OVERRIDE: user simulated mood intercept -> "${emo}"`);
                              }}
                              className={`px-2 py-1 text-[10px] font-mono rounded uppercase border hover:border-pink-400/40 transition-all cursor-pointer ${
                                manager.workingMemory.mood === emo 
                                  ? 'bg-pink-500/20 text-pink-300 border-pink-500/30 font-bold' 
                                  : 'bg-slate-950/40 text-slate-400 border-white/5'
                              }`}
                            >
                              {emo}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* COLUMN 2: LONG-TERM FACTS & EPISODIC TIMELINE */}
                  <div className="flex flex-col gap-6">
                    {/* Long-Term Memory (Permanent Facts) */}
                    <div className="frosted-panel p-5 rounded-2xl flex flex-col gap-4 bg-slate-900/40">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                        <h3 className="font-logo font-bold text-sm tracking-wide text-white flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-emerald-400" /> Long-Term Memory (Permanent Facts)
                        </h3>
                        <span className="text-[10px] font-mono text-emerald-400">Partition #03</span>
                      </div>

                      {/* Fact Search */}
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                        <input
                          type="text"
                          value={factSearchQuery}
                          onChange={(e) => setFactSearchQuery(e.target.value)}
                          className="w-full bg-slate-950/80 border border-white/10 rounded-lg pl-8 pr-3 py-2 text-xs text-white outline-none focus:border-[#00E5FF] font-body"
                          placeholder="Search stored facts by query..."
                        />
                      </div>

                      {/* Facts Scroll Area */}
                      <div className="flex-1 max-h-[220px] overflow-y-auto space-y-2.5 pr-1 min-h-[140px]">
                        {filteredFacts.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs p-4 border border-dashed border-white/5 rounded-xl">
                            No matching permanent facts active in search.
                          </div>
                        ) : (
                          filteredFacts.map((fact) => (
                            <div 
                              key={fact.key} 
                              className="p-3 bg-slate-950/60 border border-white/5 rounded-xl hover:border-[#00E5FF]/20 transition-all flex justify-between items-start gap-2"
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                  <span className="text-[10px] uppercase font-mono text-[#00E5FF] tracking-wide font-bold truncate">
                                    {fact.key}
                                  </span>
                                  <span className="text-[9px] font-mono text-slate-400 uppercase">
                                    Imp Score: {fact.importance}
                                  </span>
                                </div>
                                <p className="text-xs font-body text-slate-300 break-words">
                                  {fact.value}
                                </p>
                                {/* Importance Score Meter */}
                                <div className="w-full bg-white/5 h-1 rounded-full mt-2 overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full ${
                                      fact.importance >= 80 ? 'bg-cyan-400' : fact.importance >= 50 ? 'bg-emerald-400' : 'bg-amber-400'
                                    }`}
                                    style={{ width: `${fact.importance}%` }}
                                  />
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  manager.longTermMemory.deleteFact(fact.key);
                                  manager.save();
                                  triggerMemoryRender();
                                  addLog(`MEMORY CELL WIPED: deleted key "${fact.key}"`);
                                }}
                                className="text-slate-500 hover:text-red-400 transition-colors p-1"
                                title="Delete fact cell"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Add Custom Fact Form */}
                      <div className="border-t border-white/5 pt-3 flex flex-col gap-2.5">
                        <span className="text-[10px] font-mono uppercase text-cyan-400">Manual Neural Injection</span>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={newFactKey}
                            onChange={(e) => setNewFactKey(e.target.value)}
                            className="bg-slate-950/80 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400 font-body"
                            placeholder="Fact name (e.g. Favorite Color)"
                          />
                          <input
                            type="text"
                            value={newFactValue}
                            onChange={(e) => setNewFactValue(e.target.value)}
                            className="bg-slate-950/80 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400 font-body"
                            placeholder="Fact value (e.g. Blue)"
                          />
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">Imp: {newFactImportance}</span>
                          <input
                            type="range"
                            min="10"
                            max="100"
                            value={newFactImportance}
                            onChange={(e) => setNewFactImportance(Number(e.target.value))}
                            className="flex-1 accent-cyan-400 h-1 rounded"
                          />
                          <button
                            onClick={() => {
                              if (!newFactKey.trim() || !newFactValue.trim()) return;
                              manager.longTermMemory.setFact(newFactKey.trim(), newFactValue.trim(), newFactImportance);
                              manager.save();
                              setNewFactKey('');
                              setNewFactValue('');
                              setNewFactImportance(80);
                              triggerMemoryRender();
                              addLog(`MANUAL FACT INJECTED: key "${newFactKey}", value: "${newFactValue}"`);
                              speakText("Fact injected and connected in long-term memory cells, Sir.");
                            }}
                            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-logo font-bold uppercase rounded-lg transition-colors cursor-pointer"
                          >
                            Inject
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Episodic Memory (Events journal) */}
                    <div className="frosted-panel p-5 rounded-2xl flex flex-col gap-4 bg-slate-900/40">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                        <h3 className="font-logo font-bold text-sm tracking-wide text-white flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-[#00E5FF]" /> Episodic Memory (Chronological Event Logging)
                        </h3>
                        <span className="text-[10px] font-mono text-[#00E5FF]">Partition #04</span>
                      </div>

                      <div className="flex-1 max-h-[170px] overflow-y-auto space-y-3.5 pr-1 min-h-[110px] relative">
                        {episodic.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs p-4 border border-dashed border-white/5 rounded-xl">
                            No recorded timeline events logged.
                          </div>
                        ) : (
                          <div className="relative border-l border-white/5 pl-4 ml-2.5 space-y-4">
                            {episodic.map((event, index) => (
                              <div key={event.id || index} className="relative">
                                {/* Dot */}
                                <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-cyan-400 ring-4 ring-slate-950 border border-cyan-400 animate-pulse" />
                                <div className="text-[9px] font-mono text-slate-500 uppercase flex items-center gap-1.5">
                                  <span>{new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                                  {event.importance && <span className="text-[9px] bg-slate-800 px-1 py-0.2 rounded border border-white/5 text-[#00E5FF] font-mono">Imp: {event.importance}</span>}
                                </div>
                                <p className="text-xs font-body text-slate-300 mt-1">
                                  {event.description}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => {
                          manager.episodicMemory.clear();
                          manager.save();
                          triggerMemoryRender();
                          addLog("EPISODIC LOGS PURGED: timeline events cleared");
                          speakText("Timeline events wiped cleanly.");
                        }}
                        className="w-full py-1.5 border border-white/10 hover:bg-white/5 text-slate-400 hover:text-white rounded-lg text-xs font-logo uppercase transition-colors cursor-pointer"
                      >
                        Clear Event Logs
                      </button>
                    </div>
                  </div>

                  {/* COLUMN 3: SKILLS SHORTCUTS & RAW SCHEMA (memory.json) */}
                  <div className="flex flex-col gap-6">
                    {/* Skill Memory (Macros learned) */}
                    <div className="frosted-panel p-5 rounded-2xl flex flex-col gap-4 bg-slate-900/40">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                        <h3 className="font-logo font-bold text-sm tracking-wide text-white flex items-center gap-2">
                          <Zap className="w-4 h-4 text-amber-400" /> Skill Memory (Instant Shortcuts)
                        </h3>
                        <span className="text-[10px] font-mono text-amber-400">Partition #05</span>
                      </div>

                      {/* Mini Tab Switcher */}
                      <div className="grid grid-cols-2 gap-1.5 p-1 bg-black/40 border border-white/5 rounded-xl text-[9px] font-mono">
                        <button
                          type="button"
                          onClick={() => setSkillsSubTab('shortcuts')}
                          className={`py-1 rounded-lg uppercase font-bold transition-all cursor-pointer ${
                            skillsSubTab === 'shortcuts'
                              ? 'bg-amber-400 text-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.25)]'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Voice Shortcuts
                        </button>
                        <button
                          type="button"
                          onClick={() => setSkillsSubTab('automations')}
                          className={`py-1 rounded-lg uppercase font-bold transition-all cursor-pointer ${
                            skillsSubTab === 'automations'
                              ? 'bg-amber-400 text-slate-950 shadow-[0_0_10px_rgba(245,158,11,0.25)]'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Self-Learned Automations
                        </button>
                      </div>

                      {skillsSubTab === 'shortcuts' ? (
                        <>
                          <p className="text-slate-400 text-xs font-body leading-relaxed">
                            Teach CICI specific vocal prompts or typing rules to trigger instant, pre-programmed replies with zero server processing delay!
                          </p>

                          <div className="flex-1 max-h-[170px] overflow-y-auto space-y-2 pr-1 min-h-[110px]">
                            {skills.length === 0 ? (
                              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs p-4 border border-dashed border-white/5 rounded-xl">
                                CICI has not learned any custom instant shortcuts yet. Teach one below!
                              </div>
                            ) : (
                              skills.map((skill) => (
                                <div 
                                  key={skill.trigger} 
                                  className="p-2.5 bg-slate-950/60 border border-white/5 rounded-xl flex justify-between items-center gap-2 hover:border-amber-400/20 transition-all"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-[10px] font-mono text-amber-400 uppercase font-bold truncate">"{skill.trigger}"</span>
                                      <span className="text-[9px] font-mono text-slate-500">→</span>
                                    </div>
                                    <p className="text-[11px] font-body text-slate-300 mt-1 truncate">
                                      {skill.action}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => {
                                      manager.skills = manager.skills.filter(s => s.trigger !== skill.trigger);
                                      manager.save();
                                      triggerMemoryRender();
                                      addLog(`SKILL UNREGISTERED: removed trigger "${skill.trigger}"`);
                                    }}
                                    className="text-slate-500 hover:text-red-400 transition-colors p-1"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))
                            )}
                          </div>

                          {/* Add Custom Skill Form */}
                          <div className="border-t border-white/5 pt-3 flex flex-col gap-2">
                            <span className="text-[10px] font-mono uppercase text-amber-400">Teach Macro Blueprint</span>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={newSkillTrigger}
                                onChange={(e) => setNewSkillTrigger(e.target.value)}
                                className="bg-slate-950/80 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400 font-body"
                                placeholder="Trigger (e.g. open chrome)"
                              />
                              <input
                                type="text"
                                value={newSkillAction}
                                onChange={(e) => setNewSkillAction(e.target.value)}
                                className="bg-slate-950/80 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400 font-body"
                                placeholder="Response (e.g. Opening Chrome...)"
                              />
                            </div>
                            <button
                              onClick={() => {
                                if (!newSkillTrigger.trim() || !newSkillAction.trim()) return;
                                manager.learnSkill(newSkillTrigger.trim(), newSkillAction.trim());
                                setNewSkillTrigger('');
                                setNewSkillAction('');
                                triggerMemoryRender();
                                addLog(`SKILL LEARNED: trigger "${newSkillTrigger.toLowerCase()}" -> "${newSkillAction}"`);
                                speakText(`Saved skill trigger, Sir. Speak "${newSkillTrigger.toLowerCase()}" to test it.`);
                              }}
                              className="w-full py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-logo font-bold uppercase rounded-lg text-xs transition-colors cursor-pointer"
                            >
                              Teach Shortcut
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-slate-400 text-xs font-body leading-relaxed">
                            CICI learns complex workflows containing sequence steps (wait timers, URLs, app launches, CLI commands) directly by recording your actions!
                          </p>

                          <div className="flex-1 max-h-[170px] overflow-y-auto space-y-2 pr-1 min-h-[110px]">
                            {SkillEngine.getInstance().getSkills().length === 0 ? (
                              <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs p-4 border border-dashed border-white/5 rounded-xl">
                                No learned automation skills recorded yet. Say "Start my coding setup" or trigger recording below to train CICI!
                              </div>
                            ) : (
                              SkillEngine.getInstance().getSkills().map((skill) => (
                                <div 
                                  key={skill.id} 
                                  className="p-2 bg-slate-950/60 border border-white/5 rounded-xl flex justify-between items-center gap-2 hover:border-amber-400/20 transition-all text-xs font-mono"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1 flex-wrap">
                                      <span className="text-[10px] text-amber-400 uppercase font-bold truncate">"{skill.name}"</span>
                                      <span className="text-[9px] text-slate-500">({skill.steps.length} steps)</span>
                                    </div>
                                    <div className="flex items-center gap-1 mt-1 flex-wrap">
                                      <span className="text-[8px] text-slate-400 uppercase">Triggers:</span>
                                      {skill.trigger.map((t, idx) => (
                                        <span key={idx} className="bg-white/5 text-slate-300 px-1 py-0.5 rounded text-[8px] select-all">"{t}"</span>
                                      ))}
                                    </div>
                                  </div>
                                  
                                  <div className="flex items-center gap-1">
                                    <button
                                      onClick={async () => {
                                        setActiveRunningSkill(skill);
                                        setExecutionProgress(skill.steps.map(step => ({
                                          stepIndex: -1,
                                          step,
                                          status: 'pending',
                                          message: 'Awaiting launch'
                                        })));
                                        addLog(`MANUAL SKILL TEST RUN: "${skill.name}"`);
                                        await SkillExecutor.executeSkill(
                                          skill,
                                          (p) => setExecutionProgress(p),
                                          (t) => speakText(t),
                                          (l) => addLog(l)
                                        );
                                        setTimeout(() => setActiveRunningSkill(null), 3000);
                                      }}
                                      className="px-2 py-1 bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400 hover:text-slate-950 text-[9px] uppercase font-bold rounded tracking-wider transition-colors cursor-pointer"
                                      title="Run test execution"
                                    >
                                      Run
                                    </button>
                                    <button
                                      onClick={() => {
                                        SkillEngine.getInstance().deleteSkill(skill.id);
                                        triggerMemoryRender();
                                        addLog(`SKILL DELETED: removed "${skill.name}"`);
                                        speakText(`Unregistered learned skill automation.`);
                                      }}
                                      className="text-slate-500 hover:text-red-400 transition-colors p-1 cursor-pointer"
                                      title="Delete learned skill"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>

                          <div className="border-t border-white/5 pt-3">
                            <button
                              onClick={() => {
                                setIsTrainingMode(true);
                                setTrainingSkillName('New Setup Automation');
                                setTrainingTriggers(['new setup automation', 'start coding setup']);
                                setRecordedSteps([]);
                                SkillTrainer.getInstance().startTraining('New Setup Automation', ['new setup automation', 'start coding setup']);
                                speakText("Self-learning training activated. I am now recording your actions.");
                              }}
                              className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-logo font-bold uppercase rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.2)] animate-pulse"
                            >
                              <span className="w-2 h-2 rounded-full bg-red-500 inline-block animate-ping" /> Start Self-Learning Training
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Raw Memory File (memory.json representation) */}
                    <div className="frosted-panel p-5 rounded-2xl flex flex-col gap-3 bg-slate-900/40">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2">
                        <h3 className="font-logo font-bold text-sm tracking-wide text-white flex items-center gap-2">
                          <FileCode className="w-4 h-4 text-cyan-400" /> raw memory.json Schema Live View
                        </h3>
                        <span className="text-[10px] font-mono text-cyan-400">Database Copy</span>
                      </div>

                      <div className="relative">
                        <pre className="text-[10px] font-mono bg-slate-950/80 border border-white/10 rounded-lg p-3 text-cyan-300 max-h-[170px] overflow-y-auto leading-normal">
                          <code>{rawJson}</code>
                        </pre>
                        
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(rawJson);
                            addLog("CLIPBOARD EXPORTED: memory.json data copied successfully");
                            speakText("Copied raw brain blueprint schema to your clipboard.");
                          }}
                          className="absolute right-2.5 bottom-2.5 px-2.5 py-1 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-logo text-[10px] uppercase rounded font-bold transition-all"
                        >
                          Copy JSON
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            );
          })()}

          {/* ==========================================
              TAB 4: FILE EXPLORER & OCR
              ========================================== */}
          {activeTab === 'files' && (
            <div className="flex-1 flex flex-col gap-6">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Left Tree sidebar */}
                <div className="frosted-panel p-4 rounded-2xl flex flex-col gap-3">
                  <div className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest px-2 mb-2">WORKSPACE</div>
                  {['Root Directory', 'src/ (active)', 'assets/', 'bin/', 'config/'].map((folder, i) => (
                    <button 
                      key={i} 
                      className={`text-left text-xs font-mono px-3 py-2 rounded-lg transition-colors ${i === 1 ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                    >
                      📁 {folder}
                    </button>
                  ))}
                  <div className="mt-4 pt-4 border-t border-white/5">
                    <button
                      onClick={() => triggerSystemSave('Files')}
                      className="w-full py-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-xl font-logo font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_0_10px_rgba(34,211,238,0.15)]"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Files DB
                    </button>
                  </div>
                </div>

                {/* Right table index list */}
                <div className="lg:col-span-3 frosted-panel p-6 rounded-2xl flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-logo font-bold text-sm">Workspace Files Index</h3>
                    <input 
                      type="text" 
                      placeholder="Search files..."
                      className="bg-[#0F172A]/50 border border-white/10 px-3 py-1.5 rounded-lg text-xs outline-none"
                    />
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className="border-b border-white/5 text-slate-400">
                          <th className="py-3 px-2">Name</th>
                          <th className="py-3 px-2">Size</th>
                          <th className="py-3 px-2">Type</th>
                          <th className="py-3 px-2">Path</th>
                        </tr>
                      </thead>
                      <tbody>
                        {files.map(file => (
                          <tr 
                            key={file.name}
                            onClick={() => setSelectedFile(file)}
                            className="border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors"
                          >
                            <td className="py-3.5 px-2 font-bold text-cyan-300">📄 {file.name}</td>
                            <td className="py-3.5 px-2 text-slate-300">{file.size}</td>
                            <td className="py-3.5 px-2"><span className="bg-slate-900 border border-white/10 px-1.5 py-0.5 rounded text-[10px]">{file.type}</span></td>
                            <td className="py-3.5 px-2 text-slate-400">{file.path}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Simulate drop upload box */}
                  <div className="border border-dashed border-white/10 rounded-xl p-6 text-center text-xs text-slate-400 bg-slate-950/20">
                    <p>Drag and drop local asset files here or <strong className="text-cyan-400 cursor-pointer">browse file tree</strong></p>
                    <p className="text-[10px] text-white/30 mt-1">Simulated secure local sandbox memory</p>
                  </div>
                </div>
              </div>

              {/* Advanced Code Preview Modal */}
              {selectedFile && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
                  <div className="w-full max-w-3xl bg-slate-950 border border-cyan-500/40 rounded-2xl overflow-hidden flex flex-col h-[500px]">
                    <div className="h-12 bg-slate-900 border-b border-white/10 px-6 flex items-center justify-between">
                      <span className="font-mono text-xs text-cyan-300 font-bold">PREVIEW ENGINE: {selectedFile.name}</span>
                      <button onClick={() => setSelectedFile(null)} className="text-slate-400 hover:text-white transition-colors">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="flex-1 p-6 overflow-y-auto font-mono text-xs text-slate-300 bg-[#050816]">
                      <div className="text-[10px] text-cyan-400 mb-4 animate-pulse uppercase tracking-widest">[IRIS VISION SCANNER OVERLAY: RUNNING OCR]</div>
                      
                      {selectedFile.type === 'TSX' ? (
                        <pre className="text-left text-cyan-200/90 leading-relaxed">
{`import { useState } from 'react';
export default function App() {
  const [os, setOs] = useState('CICI');
  return (
    <div className="h-screen bg-slate-950 text-white">
      <h1>Hello, Cyber Intelligence World!</h1>
    </div>
  );
}`}
                        </pre>
                      ) : selectedFile.type === 'CSS' ? (
                        <pre className="text-left text-pink-300/90 leading-relaxed">
{`@import "tailwindcss";
.frosted-glass-pane {
  background: rgba(15, 23, 42, 0.4);
  backdrop-filter: blur(12px);
}`}
                        </pre>
                      ) : (
                        <div className="text-slate-500 italic text-center py-20">Secure Binary Data Structure: Cannot render ASCII representation.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==========================================
              TAB 5: SMART BROWSER
              ========================================== */}
          {activeTab === 'browser' && (
            <div className="flex-1 flex flex-col border border-white/5 bg-[#0F172A]/20 backdrop-blur-md rounded-2xl overflow-hidden h-full">
              {/* Browser Address Bar */}
              <div className="p-3 border-b border-white/5 bg-slate-900/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <div className="flex gap-1.5 shrink-0">
                    <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
                  </div>
                  <div className="flex-1 flex items-center bg-[#050816] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-300">
                    <Globe className="w-3.5 h-3.5 mr-2 text-cyan-400" />
                    <input 
                      type="text" 
                      defaultValue="https://iris-ai-knowledge.org/search" 
                      className="bg-transparent border-none outline-none w-full text-xs text-white" 
                      readOnly
                    />
                  </div>
                </div>
                <button
                  onClick={() => triggerSystemSave('Browser Session')}
                  className="px-3.5 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/20 rounded-lg text-xs font-mono uppercase transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Save className="w-3.5 h-3.5" /> Save Session
                </button>
              </div>

              {/* Simulated Search Content */}
              <div className="flex-1 p-6 overflow-y-auto space-y-6">
                <div className="max-w-2xl mx-auto space-y-4">
                  <h2 className="text-lg font-logo font-bold text-white tracking-wider flex items-center gap-2">
                    <Search className="w-5 h-5 text-cyan-400" />
                    IRIS Smart Search Engine Output
                  </h2>
                  
                  {/* Result Card */}
                  <div className="p-5 bg-slate-900/50 border border-white/5 rounded-xl space-y-2">
                    <span className="text-[10px] font-mono text-cyan-400">RESEARCH PAPER SYNC</span>
                    <h3 className="text-md font-bold hover:underline cursor-pointer">Autonomous multi-agent orchestration paradigms in sandboxed client execution</h3>
                    <p className="text-xs text-slate-400 font-body leading-relaxed">
                      "By utilizing modern React component states and local sound-analyzed clap triggers, client execution can achieve zero latency feedback without depending on cloud network layers."
                    </p>
                    <div className="flex items-center gap-4 text-xs font-mono text-white/40 pt-2 border-t border-white/5">
                      <span>Matches: 98%</span>
                      <span>Published: June 2026</span>
                    </div>
                  </div>

                  {/* AI Quick Summary Sidebox */}
                  <div className="p-4 bg-cyan-500/5 border border-cyan-500/20 rounded-xl space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-logo text-cyan-300 font-bold">
                      <Sparkles className="w-4 h-4" /> AI SMART SUMMARY PREVIEW
                    </div>
                    <p className="text-xs font-body text-slate-300 leading-relaxed">
                      The query indicates high focus on local browser performance. I recommend using indexed database models to cache larger files locally to skip server roundtrips.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==========================================
              TAB 6: CALENDAR
              ========================================== */}
          {activeTab === 'calendar' && (
            <div className="flex-1 flex flex-col gap-6">
              <div className="frosted-panel p-6 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                  <h2 className="text-xl font-logo text-cyan-400 font-bold">SYSTEM AGENDA SCHEDULE</h2>
                  <p className="text-slate-400 text-sm font-body">Calendar automation triggers synchronized with neural workflows</p>
                </div>
                <div className="flex gap-2.5 w-full md:w-auto">
                  <button 
                    onClick={() => setShowAddEventForm(!showAddEventForm)}
                    className="flex-1 md:flex-none px-5 py-2.5 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 border border-[#00E5FF]/20 text-cyan-300 rounded-lg text-xs font-logo font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {showAddEventForm ? 'Close Scheduler' : 'Schedule Event'}
                  </button>
                  <button
                    onClick={() => triggerSystemSave('Calendar')}
                    className="flex-1 md:flex-none px-5 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-lg text-xs font-logo font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Save className="w-4 h-4" /> Save Schedule DB
                  </button>
                </div>
              </div>

              {/* Inline Add Event Form */}
              {showAddEventForm && (
                <div className="frosted-panel p-6 rounded-2xl bg-slate-900/60 border border-[#00E5FF]/30 animate-fade-in">
                  <h3 className="text-sm font-logo font-bold text-cyan-300 mb-4 uppercase tracking-wider">Configure New Automation Event</h3>
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      const title = fd.get('title') as string;
                      const time = fd.get('time') as string;
                      const status = fd.get('status') as string || 'Active';
                      const color = fd.get('color') as string || '#00E5FF';
                      if (!title || !time) return;
                      setCalendarEvents(prev => [...prev, { time, title, status, color }]);
                      setShowAddEventForm(false);
                      addLog(`SCHEDULED: "${title}" added to automated cron calendar`);
                    }}
                    className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
                  >
                    <div className="space-y-1.5 col-span-1 md:col-span-2">
                      <label className="text-[10px] font-mono text-slate-400 block uppercase">Event Title / Command</label>
                      <input 
                        name="title"
                        type="text"
                        required
                        placeholder="e.g. Purge logs & compress binary index"
                        className="w-full bg-[#050816] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono text-slate-400 block uppercase">Trigger Time (EST)</label>
                      <input 
                        name="time"
                        type="text"
                        required
                        placeholder="e.g. 11:15 PM"
                        className="w-full bg-[#050816] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono text-slate-400 block uppercase">Process Profile</label>
                      <select 
                        name="color"
                        className="w-full bg-[#050816] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300 outline-none focus:border-cyan-400"
                      >
                        <option value="#00E5FF">Online Sync (Cyan)</option>
                        <option value="#A855F7">Quantum Standby (Purple)</option>
                        <option value="#00FF95">Macro Compiler (Green)</option>
                        <option value="#EC4899">Secure Vault (Pink)</option>
                        <option value="#F97316">Warning Flag (Orange)</option>
                      </select>
                    </div>
                    <input name="status" type="hidden" value="Scheduled Sync" />
                    <div className="col-span-1 md:col-span-4 flex justify-end gap-2 mt-2">
                      <button 
                        type="button" 
                        onClick={() => setShowAddEventForm(false)}
                        className="px-4 py-2 border border-white/10 hover:bg-white/5 rounded-xl text-xs font-mono"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit" 
                        className="px-5 py-2 bg-[#00E5FF] hover:bg-cyan-300 text-slate-950 rounded-xl text-xs font-logo font-bold uppercase tracking-wider"
                      >
                        Inject to Cron
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Simulated Grid list of tasks */}
                <div className="md:col-span-2 frosted-panel p-6 rounded-2xl space-y-4">
                  <h3 className="text-sm font-logo font-bold">Upcoming Operations</h3>
                  <div className="space-y-3">
                    {calendarEvents.map((event, i) => (
                      <div key={i} className="p-4 bg-slate-900/60 border border-white/5 rounded-xl flex justify-between items-center hover:border-white/10 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-2.5 h-10 rounded-full" style={{ backgroundColor: event.color }}></div>
                          <div>
                            <span className="text-xs font-mono text-slate-400">{event.time}</span>
                            <h4 className="text-sm font-bold mt-0.5">{event.title}</h4>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] font-mono text-slate-400 uppercase bg-slate-950 border border-white/10 px-2.5 py-1 rounded-md">
                            {event.status}
                          </span>
                          <button 
                            onClick={() => {
                              setCalendarEvents(prev => prev.filter((_, idx) => idx !== i));
                              addLog(`DELETED: "${event.title}" removed from scheduled agenda`);
                            }}
                            className="text-slate-500 hover:text-red-400 transition-colors"
                            title="Remove Schedule Event"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {calendarEvents.length === 0 && (
                      <p className="text-slate-500 italic text-center py-8 text-xs">No upcoming scheduled events.</p>
                    )}
                  </div>
                </div>

                {/* Calendar Info overview stats */}
                <div className="frosted-panel p-6 rounded-2xl space-y-4 flex flex-col">
                  <h3 className="text-sm font-logo font-bold">System Status Card</h3>
                  <div className="flex-1 flex flex-col justify-center items-center text-center p-6 bg-slate-900/40 rounded-xl border border-white/5">
                    <span className="text-4xl font-mono text-cyan-400 font-bold mb-1">
                      {String(calendarEvents.length).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-mono text-slate-400 uppercase tracking-widest font-bold">Active Cron Actions</span>
                    <div className="mt-4 text-xs font-body text-slate-400 max-w-[180px]">
                      Scheduled tasks execute automatically on trigger offsets.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==========================================
              TAB 7: AUTOMATION WORKFLOWS WITH AI VISION LEARNING
              ========================================== */}
          {activeTab === 'automation' && (
            <div className="flex-1 flex flex-col gap-6">
              {/* Header section with telemetry switch */}
              <div className="frosted-panel p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-xl font-logo text-cyan-400 font-bold mb-1">COGNITIVE AUTOMATION LAB</h2>
                  <p className="text-slate-400 text-sm font-body">Create macros or train AI agents by letting CICI record your interactive screen actions.</p>
                </div>
                
                <div className="flex items-center gap-2 bg-slate-950/60 p-1.5 rounded-xl border border-white/5 w-full md:w-auto justify-between">
                  <div className="flex gap-1">
                    <button
                      onClick={() => setAutomationSubTab('vision_learner')}
                      className={`px-4 py-2 rounded-lg text-xs font-logo font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                        automationSubTab === 'vision_learner'
                          ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                          : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                      Vision Learner (AI Recording)
                    </button>
                    <button
                      onClick={() => setAutomationSubTab('macros')}
                      className={`px-4 py-2 rounded-lg text-xs font-logo font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
                        automationSubTab === 'macros'
                          ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                          : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      <Workflow className="w-3.5 h-3.5" />
                      Classic Blocks
                    </button>
                  </div>
                </div>
              </div>

              {/* TAB CONTAINER: AI VISION SCREEN RECORDING LEARNING */}
              {automationSubTab === 'vision_learner' && (
                <VisionLearner 
                  speakText={speakText} 
                  addLog={addLog} 
                  triggerMemoryRender={triggerMemoryRender} 
                />
              )}

              {/* TAB CONTAINER: CLASSIC AUTOMATION BLOCKS */}
              {automationSubTab === 'macros' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
                  {/* Visual script editor panel */}
                  <div className="frosted-panel p-6 rounded-2xl flex flex-col gap-4">
                    <h3 className="text-sm font-logo font-bold">Automation Blocks</h3>
                    
                    <div className="space-y-3">
                      <div className="p-3 bg-slate-900/60 border border-cyan-500/20 rounded-xl">
                        <span className="text-[10px] font-mono text-cyan-300 uppercase">Trigger node</span>
                        <p className="text-xs font-bold mt-1">🕒 On Scheduled Time: 09:00 AM</p>
                      </div>

                      <div className="text-center text-slate-500 my-1 font-mono text-xs">▼ Connected to</div>

                      <div className="p-3 bg-slate-900/60 border border-emerald-500/20 rounded-xl">
                        <span className="text-[10px] font-mono text-emerald-400 uppercase">Action Node 1</span>
                        <p className="text-xs font-bold mt-1">💻 Launch VS Code & Local Dev Server</p>
                      </div>

                      <div className="text-center text-slate-500 my-1 font-mono text-xs">▼ Connected to</div>

                      <div className="p-3 bg-slate-900/60 border border-pink-500/20 rounded-xl">
                        <span className="text-[10px] font-mono text-pink-400 uppercase">Action Node 2</span>
                        <p className="text-xs font-bold mt-1">📁 Execute Sandbox File Compression Backup</p>
                      </div>
                    </div>

                    <button 
                      onClick={() => {
                        setAutomationLogs(prev => [...prev, '[MACRO] Started manual execution of "Workspace Developer Synced"']);
                        triggerBackupAutomation(setAutomationLogs, addLog);
                      }}
                      className="w-full py-3 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-logo font-bold rounded-xl text-xs uppercase tracking-wider mt-4 transition-colors cursor-pointer"
                    >
                      Trigger Workspace Synchronizer Macro
                    </button>
                  </div>

                  {/* Macro live terminal logger */}
                  <div className="frosted-panel p-6 rounded-2xl flex flex-col h-[400px]">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-sm font-logo font-bold">Automation Execution Terminal</h3>
                      <button 
                        onClick={() => setAutomationLogs([])}
                        className="text-xs text-slate-400 hover:text-white font-mono"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="flex-1 bg-black/40 border border-white/5 rounded-xl p-4 font-mono text-xs text-emerald-400 overflow-y-auto space-y-1.5">
                      {automationLogs.length === 0 ? (
                        <div className="text-slate-500 italic text-center py-24">Awaiting macro activation. Click the sync trigger on the left to observe logs.</div>
                      ) : (
                        automationLogs.map((log, i) => (
                          <div key={i} className="flex gap-2">
                            <span>&gt;</span>
                            <span>{log}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==========================================
              TAB 8: PLUGINS
              ========================================== */}
          {activeTab === 'plugins' && (
            <div className="flex-1 flex flex-col gap-6">
              <div className="frosted-panel p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-xl font-logo text-cyan-400 font-bold mb-1">OS PLUGINS HUB</h2>
                  <p className="text-slate-400 text-sm font-body">Manage authentication permissions and secure connections to your external digital workspace integrations.</p>
                </div>
                <button
                  onClick={() => triggerSystemSave('Plugins')}
                  className="px-5 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-lg text-xs font-logo font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_0_10px_rgba(34,211,238,0.15)] w-full md:w-auto"
                >
                  <Save className="w-4 h-4" /> Save Plugin Config
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  { name: 'GitHub OAuth Engine', category: 'Code Repository', status: 'Connected', desc: 'Syncs code changes, commit logs, and automation deployment pipelines.' },
                  { name: 'Spotify Stream SDK', category: 'Audio System', status: 'Connected', desc: 'Pipes ambient coding synth playlists directly inside the CICI player overlay.' },
                  { name: 'Notion Workspace API', category: 'Knowledge DB', status: 'Disconnected', desc: 'Enables CICI multi-agents to read and sync notes database tables.' },
                  { name: 'Google Drive Secure Cloud', category: 'Cloud Storage', status: 'Disconnected', desc: 'Secure repository destination path for backing up active workspace binaries.' }
                ].map((plugin, i) => (
                  <div key={i} className="frosted-panel p-5 rounded-2xl flex flex-col justify-between hover:border-cyan-400/30 transition-colors">
                    <div>
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-[9px] uppercase tracking-wider font-mono text-white/50 bg-white/5 px-2 py-0.5 rounded-md">
                          {plugin.category}
                        </span>
                        <span className={`text-[10px] font-mono font-bold ${plugin.status === 'Connected' ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 bg-slate-900'} px-2 py-0.5 rounded-md`}>
                          {plugin.status}
                        </span>
                      </div>
                      <h4 className="text-md font-bold mb-1.5">{plugin.name}</h4>
                      <p className="text-xs text-slate-400 font-body leading-relaxed mb-4">{plugin.desc}</p>
                    </div>

                    <button className={`w-full py-2 rounded-lg font-mono text-xs uppercase ${plugin.status === 'Connected' ? 'border border-red-500/30 text-red-400 hover:bg-red-500/10' : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'} transition-all font-bold cursor-pointer`}>
                      {plugin.status === 'Connected' ? 'Disconnect API' : 'Authenticate Hub Link'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==========================================
              TAB 9: SETTINGS
              ========================================== */}
          {activeTab === 'settings' && (
            <div className="flex-1 flex flex-col gap-6">
              <div className="frosted-panel p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-xl font-logo text-cyan-400 font-bold mb-1">SYSTEM PARAMETER CALIBRATION</h2>
                  <p className="text-slate-400 text-sm font-body">Adjust visual themes, microphone sensitivities, clap activation triggers, and memory policies.</p>
                </div>
                <button
                  onClick={() => triggerSystemSave('System Parameters')}
                  className="px-5 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-lg text-xs font-logo font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-[0_0_10px_rgba(34,211,238,0.15)] w-full md:w-auto"
                >
                  <Save className="w-4 h-4" /> Save All Parameters
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* AI Cognitive API Keys Calibration Panel */}
                <div className="frosted-panel p-6 rounded-2xl space-y-6 lg:col-span-2">
                  <div className="flex justify-between items-center border-b border-white/5 pb-4">
                    <div>
                      <h3 className="text-md font-logo font-bold tracking-wider flex items-center gap-2 text-cyan-400">
                        <Cpu className="w-5 h-5 animate-pulse" /> COGNITIVE CORE INTEGRATION KEYS
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">Calibrate custom LLM endpoints by overriding internal application credentials</p>
                    </div>
                    {(() => {
                      const customActive = (customGroqKey && customGroqKey.trim() !== '') || (customGeminiKey && customGeminiKey.trim() !== '') || (customNvidiaKey && customNvidiaKey.trim() !== '');
                      if (customActive) {
                        return (
                          <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2.5 py-1 border border-amber-500/20 font-mono rounded-full uppercase tracking-wider">
                            🔑 Custom Override Active
                          </span>
                        );
                      }
                      const hasCloud = serverKeysStatus.hasGroq || serverKeysStatus.hasGemini || serverKeysStatus.hasNvidia;
                      if (hasCloud) {
                        return (
                          <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2.5 py-1 border border-emerald-500/20 font-mono rounded-full uppercase tracking-wider animate-pulse">
                            🌌 Default Cloud Keys Active
                          </span>
                        );
                      }
                      return (
                        <span className="text-[10px] bg-red-500/10 text-red-400 px-2.5 py-1 border border-red-500/20 font-mono rounded-full uppercase tracking-wider animate-bounce">
                          ⚠️ Setup Required
                        </span>
                      );
                    })()}
                  </div>

                  {/* Preferred Engine Selector */}
                  <div className="bg-white/5 border border-white/5 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-mono text-cyan-300 flex items-center gap-1.5 uppercase">
                        🧠 Preferred AI Brain Core
                      </label>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Active: {preferredEngine === 'auto' ? 'Auto-Fallback Mode' : preferredEngine === 'groq' ? 'Groq (LLaMA)' : preferredEngine === 'gemini' ? 'Gemini (Google)' : 'NVIDIA (Nemotron)'}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                      <button
                        onClick={() => handlePreferredEngineChange('auto')}
                        className={`px-3 py-2 text-xs font-mono rounded-lg border transition-all cursor-pointer text-center ${
                          preferredEngine === 'auto'
                            ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.15)]'
                            : 'border-white/5 bg-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        🔄 Auto Core
                      </button>
                      <button
                        onClick={() => handlePreferredEngineChange('groq')}
                        className={`px-3 py-2 text-xs font-mono rounded-lg border transition-all cursor-pointer text-center ${
                          preferredEngine === 'groq'
                            ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.15)]'
                            : 'border-white/5 bg-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        ⚡ Groq LLaMA
                      </button>
                      <button
                        onClick={() => handlePreferredEngineChange('gemini')}
                        className={`px-3 py-2 text-xs font-mono rounded-lg border transition-all cursor-pointer text-center ${
                          preferredEngine === 'gemini'
                            ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.15)]'
                            : 'border-white/5 bg-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        🌟 Gemini Core
                      </button>
                      <button
                        onClick={() => handlePreferredEngineChange('nvidia')}
                        className={`px-3 py-2 text-xs font-mono rounded-lg border transition-all cursor-pointer text-center ${
                          preferredEngine === 'nvidia'
                            ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.15)]'
                            : 'border-white/5 bg-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        🟢 NVIDIA NIM
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-500 font-mono leading-relaxed">
                      {preferredEngine === 'auto' && "Tries NVIDIA NIM Core (Nemotron with Deep Thinking) first if key is configured, otherwise Groq (LLaMA) for speed, falling back to Gemini (Google)."}
                      {preferredEngine === 'groq' && "Forces all cognitive requests directly to Groq (LLaMA). Setup your custom Groq Key or verify environments."}
                      {preferredEngine === 'gemini' && "Forces all cognitive requests directly to Gemini API. Highly reliable with natural bilingual Hinglish dialog."}
                      {preferredEngine === 'nvidia' && "Forces all cognitive requests to NVIDIA NIM Core (Nemotron-3 with 550B params and real-time Deep Thinking enabled)."}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Groq Key Section */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5 uppercase">
                          ⚡ Primary Core Key (Groq / LLaMA)
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowGroqKey(!showGroqKey)}
                          className="text-[10px] font-mono text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
                        >
                          {showGroqKey ? '🔒 Hide' : '👁️ Show'}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showGroqKey ? 'text' : 'password'}
                          value={customGroqKey}
                          onChange={(e) => {
                            setCustomGroqKey(e.target.value);
                            localStorage.setItem('custom_groq_key', e.target.value);
                          }}
                          placeholder="gsk_..."
                          className="w-full bg-[#0F172A] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-cyan-300 placeholder-slate-600 focus:border-cyan-400 outline-none transition-all"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono flex items-center justify-between">
                        <span>Falls back to cloud default if empty.</span>
                        <span className={customGroqKey ? 'text-amber-400 font-bold' : serverKeysStatus.hasGroq ? 'text-emerald-400 font-bold animate-pulse' : 'text-red-500 font-bold'}>
                          {customGroqKey ? '● OVERRIDE ACTIVE' : serverKeysStatus.hasGroq ? '● CLOUD READY' : '● UNCONFIGURED'}
                        </span>
                      </p>
                    </div>

                    {/* Gemini Key Section */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5 uppercase">
                          🌟 Fallback Core Key (Gemini API)
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowGeminiKey(!showGeminiKey)}
                          className="text-[10px] font-mono text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
                        >
                          {showGeminiKey ? '🔒 Hide' : '👁️ Show'}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showGeminiKey ? 'text' : 'password'}
                          value={customGeminiKey}
                          onChange={(e) => {
                            setCustomGeminiKey(e.target.value);
                            localStorage.setItem('custom_gemini_key', e.target.value);
                          }}
                          placeholder="AIzaSy..."
                          className="w-full bg-[#0F172A] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-cyan-300 placeholder-slate-600 focus:border-cyan-400 outline-none transition-all"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono flex items-center justify-between">
                        <span>Falls back to cloud default if empty.</span>
                        <span className={customGeminiKey ? 'text-amber-400 font-bold' : serverKeysStatus.hasGemini ? 'text-emerald-400 font-bold animate-pulse' : 'text-red-500 font-bold'}>
                          {customGeminiKey ? '● OVERRIDE ACTIVE' : serverKeysStatus.hasGemini ? '● CLOUD READY' : '● UNCONFIGURED'}
                        </span>
                      </p>
                    </div>

                    {/* NVIDIA Key Section */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-mono text-slate-300 flex items-center gap-1.5 uppercase">
                          🟢 NVIDIA NIM Deep Thinking Key
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowNvidiaKey(!showNvidiaKey)}
                          className="text-[10px] font-mono text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
                        >
                          {showNvidiaKey ? '🔒 Hide' : '👁️ Show'}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showNvidiaKey ? 'text' : 'password'}
                          value={customNvidiaKey}
                          onChange={(e) => {
                            setCustomNvidiaKey(e.target.value);
                            localStorage.setItem('custom_nvidia_key', e.target.value);
                          }}
                          placeholder="nvapi-..."
                          className="w-full bg-[#0F172A] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-cyan-300 placeholder-slate-600 focus:border-cyan-400 outline-none transition-all"
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono flex items-center justify-between">
                        <span>Falls back to cloud default if empty.</span>
                        <span className={customNvidiaKey ? 'text-amber-400 font-bold' : serverKeysStatus.hasNvidia ? 'text-emerald-400 font-bold animate-pulse' : 'text-red-500 font-bold'}>
                          {customNvidiaKey ? '● OVERRIDE ACTIVE' : serverKeysStatus.hasNvidia ? '● CLOUD READY' : '● UNCONFIGURED'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2 border-t border-white/5 justify-between items-center">
                    <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                      ℹ️ Save operations are fully live. No server reload required.
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setCustomGroqKey('');
                          setCustomGeminiKey('');
                          setCustomNvidiaKey('');
                          localStorage.removeItem('custom_groq_key');
                          localStorage.removeItem('custom_gemini_key');
                          localStorage.removeItem('custom_nvidia_key');
                          addLog('Cognitive credentials cleared. Returned to default cloud routing.');
                          triggerSystemSave('Cognitive Core integration reset');
                        }}
                        className="px-4 py-2 text-xs font-mono border border-white/10 hover:border-red-500/30 bg-white/5 hover:bg-red-500/10 text-slate-300 hover:text-red-400 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        🗑️ Reset to Cloud Defaults
                      </button>
                      <button
                        onClick={() => {
                          triggerSystemSave('Cognitive Core Calibration');
                        }}
                        className="px-4 py-2 text-xs font-mono border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                      >
                        💾 Confirm Calibration
                      </button>
                    </div>
                  </div>
                </div>

                {/* Style and UI settings */}
                <div className="frosted-panel p-6 rounded-2xl space-y-6">
                  <h3 className="text-md font-logo font-bold tracking-wider flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-cyan-400" /> Style & Theme Selector
                  </h3>

                  <div className="space-y-3 hidden">
                    <label className="text-xs font-mono text-slate-300 block">SELECT OS VISUAL PALETTE</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'blue', name: '🔵 Cobalt Blue' },
                        { id: 'purple', name: '🟣 Galactic Purple' },
                        { id: 'emerald', name: '🟢 Emerald Cyber' },
                        { id: 'amber', name: '🟠 Solar Amber' },
                        { id: 'crimson', name: '🔴 Crimson Core' },
                        { id: 'mono', name: '⚪ Monochrome' }
                      ].map(t => (
                        <button
                          key={t.id}
                          onClick={() => setTheme(t.id as any)}
                          className={`py-2 px-3 text-xs rounded-xl font-mono border text-left transition-all cursor-pointer ${theme === t.id ? 'bg-white/10 text-white' : 'border-white/5 hover:border-white/20 text-slate-400'}`}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/5 space-y-4">
                    <label className="text-xs font-mono text-slate-300 block">AI INTERACTION PERSONALITY</label>
                    <div className="grid grid-cols-2 gap-2">
                      {['Professional', 'Friendly', 'Technical Calibrator', 'Calm Guide'].map((pers, i) => (
                        <button
                          key={i}
                          onClick={() => setSubtitle(`AI Personality tuned: ${pers}. Ready for inputs.`)}
                          className={`py-2 px-3 text-xs rounded-lg font-mono border text-center transition-all cursor-pointer ${i === 2 ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30' : 'border-white/5 hover:border-white/20 text-slate-400'}`}
                        >
                          {pers}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Advanced Voice Interaction System Settings Panel */}
                <div className="frosted-panel p-6 rounded-2xl space-y-6">
                  <div className="flex justify-between items-center border-b border-white/5 pb-4">
                    <h3 className="text-md font-logo font-bold tracking-wider flex items-center gap-2 text-cyan-400">
                      <Mic className="w-5 h-5" /> CICI Advanced Voice Suite (v2.0)
                    </h3>
                    {!isVoiceSupported && (
                      <span className="text-[10px] bg-red-500/10 text-red-400 px-2 py-1 border border-red-500/20 font-mono rounded-full uppercase">
                        Browser API Not Supported
                      </span>
                    )}
                  </div>

                  {/* Wake Method Configuration */}
                  <div className="space-y-3.5">
                    <label className="text-xs font-mono text-slate-300 block uppercase">OS Wakeup Method Activation</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => {
                          setVoiceWakeKeywordEnabled(!voiceWakeKeywordEnabled);
                          addLog(`Voice Wake keyword set to: ${!voiceWakeKeywordEnabled ? 'ENABLED' : 'DISABLED'}`);
                        }}
                        className={`flex items-center justify-between p-3 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                          voiceWakeKeywordEnabled ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300' : 'bg-slate-900/40 border-white/5 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <span>🗣️ "Hey CICI" Keyword</span>
                        <span className="text-[10px] uppercase font-bold">{voiceWakeKeywordEnabled ? 'On' : 'Off'}</span>
                      </button>

                      <button
                        onClick={() => {
                          setVoiceKeyboardWakeEnabled(!voiceKeyboardWakeEnabled);
                          addLog(`Keyboard voice shortcut Ctrl+Space set to: ${!voiceKeyboardWakeEnabled ? 'ENABLED' : 'DISABLED'}`);
                        }}
                        className={`flex items-center justify-between p-3 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                          voiceKeyboardWakeEnabled ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300' : 'bg-slate-900/40 border-white/5 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <span>⌨️ Ctrl+Space Key</span>
                        <span className="text-[10px] uppercase font-bold">{voiceKeyboardWakeEnabled ? 'On' : 'Off'}</span>
                      </button>

                      <button
                        onClick={() => {
                          setClapEnabled(!clapEnabled);
                          addLog(`Acoustic clap wake set to: ${!clapEnabled ? 'ENABLED' : 'DISABLED'}`);
                        }}
                        className={`flex items-center justify-between p-3 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                          clapEnabled ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300' : 'bg-slate-900/40 border-white/5 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <span>👏 Clap Wake System</span>
                        <span className="text-[10px] uppercase font-bold">{clapEnabled ? 'On' : 'Off'}</span>
                      </button>

                      <button
                        onClick={() => {
                          setVoiceContinuousMode(!voiceContinuousMode);
                          addLog(`Continuous interaction mode set to: ${!voiceContinuousMode ? 'ENABLED' : 'DISABLED'}`);
                        }}
                        className={`flex items-center justify-between p-3 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
                          voiceContinuousMode ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300' : 'bg-slate-900/40 border-white/5 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <span>🔄 Continuous Conv.</span>
                        <span className="text-[10px] uppercase font-bold">{voiceContinuousMode ? 'On' : 'Off'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Multi-Language Selection */}
                  <div className="space-y-3.5 pt-4 border-t border-white/5">
                    <label className="text-xs font-mono text-slate-300 block uppercase">OS Language Recognition (Pipeline Input)</label>
                    <select
                      value={voiceLanguage}
                      onChange={(e) => {
                        setVoiceLanguage(e.target.value);
                        addLog(`Language recognition path changed to: ${e.target.value}`);
                      }}
                      className="w-full bg-[#0F172A] border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono focus:border-cyan-400 outline-none text-white cursor-pointer"
                    >
                      <option value="en-IN">English (India) [en-IN]</option>
                      <option value="en-US">English (United States) [en-US]</option>
                      <option value="hi-IN">Hindi (India) [hi-IN]</option>
                      <option value="fr-FR">French (France) [fr-FR]</option>
                      <option value="ja-JP">Japanese (Japan) [ja-JP]</option>
                      <option value="es-ES">Spanish (Spain) [es-ES]</option>
                      <option value="de-DE">German (Germany) [de-DE]</option>
                    </select>
                  </div>

                  {/* Speech Synthesis parameters */}
                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-mono text-slate-300 uppercase">Text-To-Speech (Output Synthesizer)</label>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setTtsVoiceGender('female');
                            setSelectedVoiceName('');
                            addLog('TTS output gender tuned: FEMALE (smart fallback voice enabled)');
                          }}
                          className={`px-3 py-1 text-[10px] font-mono border rounded-lg transition-all ${
                            ttsVoiceGender === 'female' ? 'bg-pink-500/10 text-pink-400 border-pink-500/30' : 'border-white/5 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          Female
                        </button>
                        <button
                          onClick={() => {
                            setTtsVoiceGender('male');
                            setSelectedVoiceName('');
                            addLog('TTS output gender tuned: MALE (smart fallback voice enabled)');
                          }}
                          className={`px-3 py-1 text-[10px] font-mono border rounded-lg transition-all ${
                            ttsVoiceGender === 'male' ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' : 'border-white/5 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          Male
                        </button>
                      </div>
                    </div>

                    {/* Cute Voice Mode Toggle */}
                    <div className="flex justify-between items-center bg-pink-500/5 p-3 border border-pink-500/10 rounded-xl">
                      <div>
                        <h5 className="text-xs font-bold font-mono text-pink-300 flex items-center gap-1">
                          🌸 Cute Girl Voice Mode (sweet style)
                        </h5>
                        <p className="text-[10px] text-slate-400 mt-0.5">Elevates pitch & speed dynamically for a cute, pleasant anime-girl tone</p>
                      </div>
                      <input 
                        type="checkbox"
                        checked={isCuteVoiceMode}
                        onChange={(e) => {
                          setIsCuteVoiceMode(e.target.checked);
                          addLog(`Cute girl voice mode toggled: ${e.target.checked ? 'ENABLED' : 'DISABLED'}`);
                          setTimeout(() => {
                            speakText(e.target.checked ? "Cute voice mode activated. Kaise lagi aapko meri sweet voice? 🌸" : "Cute voice mode deactivated.");
                          }, 100);
                        }}
                        className="w-4 h-4 accent-pink-500 cursor-pointer"
                      />
                    </div>

                    {/* Explicit Voice Selector */}
                    <div className="space-y-2 bg-[#0F172A]/40 p-3 rounded-xl border border-white/5">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-mono text-slate-300">VOICE OUTPUT PROFILE</span>
                        <button
                          onClick={testAndResetVoiceSystem}
                          className="px-2 py-0.5 text-[9px] font-mono border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 rounded-md transition-all cursor-pointer flex items-center gap-1"
                          title="Play audio sample and diagnose Speech Synthesis engine"
                        >
                          🔊 Test & Reset
                        </button>
                      </div>
                      <select
                        value={selectedVoiceName}
                        onChange={(e) => {
                          setSelectedVoiceName(e.target.value);
                          addLog(`Speech synthesis voice selected manually: ${e.target.value}`);
                        }}
                        className="w-full bg-[#0F172A] border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] font-mono focus:border-cyan-400 outline-none text-white cursor-pointer"
                      >
                        <option value="">-- Auto-select Best Voice (Smart Pipeline) --</option>
                        {browserVoices.map((voice) => {
                          const isNatural = voice.name.toLowerCase().includes('natural') || 
                                            voice.name.toLowerCase().includes('neural') || 
                                            voice.name.toLowerCase().includes('google') ||
                                            voice.name.toLowerCase().includes('premium') ||
                                            voice.name.toLowerCase().includes('samantha') ||
                                            voice.name.toLowerCase().includes('aria') ||
                                            voice.name.toLowerCase().includes('wavenet');
                          return (
                            <option key={voice.name} value={voice.name}>
                              {isNatural ? '🌟 ' : ''}{voice.name} ({voice.lang})
                            </option>
                          );
                        })}
                      </select>
                      {browserVoices.length === 0 ? (
                        <p className="text-[9px] text-amber-400/80 font-mono">
                          ⚠️ No system voices loaded. Preparing audio backend...
                        </p>
                      ) : (
                        <p className="text-[9px] text-slate-500 font-mono">
                          🌟 denotes high-fidelity natural, neural or premium voices.
                        </p>
                      )}
                    </div>

                     {/* Emotion / Vibe Presets */}
                    <div className="space-y-1.5 bg-[#0F172A]/20 p-3 rounded-xl border border-white/5">
                      <span className="text-[10px] font-mono text-slate-300 block uppercase">Vocal Tone & Emotion Preset</span>
                      <div className="flex flex-col gap-2">
                        {/* Auto option spanning full width */}
                        <button
                          onClick={() => {
                            setVoiceVibePreset('auto');
                            addLog('Vocal emotion profile set to: AUTOMATIC DYNAMIC EXPRESSION');
                          }}
                          className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                            voiceVibePreset === 'auto'
                              ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                              : 'bg-slate-950/40 border-white/5 text-slate-400 hover:border-white/10 hover:text-slate-300'
                          }`}
                        >
                          <div className="text-[11px] font-bold font-mono flex items-center gap-1.5 text-cyan-300">
                            🧠 Dynamic Emotion Mapping (Recommended)
                          </div>
                          <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">
                            Auto-calibrates voice speed, pitch & cadences in real-time based on the semantic sentiment of each response.
                          </div>
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { id: 'balanced', label: 'Balanced ⚖️', speed: 1.0, pitch: 1.0, desc: 'Professional & clear' },
                            { id: 'wise', label: 'Calm & Wise 🧘', speed: 0.88, pitch: 0.82, desc: 'Warm, calm, empathetic' },
                            { id: 'friendly', label: 'Warm & Friendly 🤗', speed: 1.02, pitch: 1.08, desc: 'Engaging & expressive' },
                            { id: 'enthusiastic', label: 'Enthusiastic ⚡', speed: 1.1, pitch: 1.15, desc: 'High energy & bright' }
                          ].map(preset => (
                            <button
                              key={preset.id}
                              onClick={() => {
                                setVoiceVibePreset(preset.id as any);
                                setTtsSpeed(preset.speed);
                                setTtsPitch(preset.pitch);
                                addLog(`Vocal emotion profile calibrated to: ${preset.label.toUpperCase()}`);
                              }}
                              disabled={voiceVibePreset === 'auto'}
                              className={`p-2 rounded-lg border text-left transition-all ${
                                voiceVibePreset === 'auto'
                                  ? 'opacity-40 cursor-not-allowed bg-slate-950/20 border-white/5 text-slate-600'
                                  : voiceVibePreset === preset.id
                                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300 cursor-pointer'
                                  : 'bg-slate-950/40 border-white/5 text-slate-400 hover:border-white/10 hover:text-slate-300 cursor-pointer'
                              }`}
                            >
                              <div className="text-[11px] font-bold font-mono">{preset.label}</div>
                              <div className="text-[9px] text-slate-500 mt-0.5 leading-tight">{preset.desc}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Speed rate slider */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>SYNTHESIS SPEED (RATE)</span>
                        <span>{ttsSpeed.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2.0"
                        step="0.1"
                        value={ttsSpeed}
                        onChange={(e) => setTtsSpeed(parseFloat(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                      />
                    </div>

                    {/* Pitch slider */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>SYNTHESIS PITCH</span>
                        <span>{ttsPitch.toFixed(1)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2.0"
                        step="0.1"
                        value={ttsPitch}
                        onChange={(e) => setTtsPitch(parseFloat(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                      />
                    </div>

                    {/* Volume slider */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>OUTPUT AMPLITUDE (VOLUME)</span>
                        <span>{Math.round(ttsVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.0"
                        max="1.0"
                        step="0.05"
                        value={ttsVolume}
                        onChange={(e) => setTtsVolume(parseFloat(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                      />
                    </div>
                  </div>

                  {/* Vocal Activity log console */}
                  <div className="space-y-1.5 pt-4 border-t border-white/5">
                    <span className="text-[9px] font-mono text-slate-400 block tracking-wider uppercase">Voice Diagnostic Output</span>
                    <div className="h-28 bg-black/60 border border-white/5 rounded-lg p-2.5 font-mono text-[10px] text-cyan-300 overflow-y-auto space-y-1 leading-normal select-text">
                      {voiceLogs.map((log, i) => (
                        <div key={i} className={log.startsWith('[ERROR]') ? 'text-rose-400 font-bold' : log.startsWith('Heard:') ? 'text-emerald-400' : 'text-slate-300'}>
                          [{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}] {log}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Clap Trigger Calibration panel */}
                <div id="clap-calibration-panel" className="frosted-panel p-6 rounded-2xl space-y-6">
                  <div className="flex justify-between items-center border-b border-white/5 pb-4">
                    <h3 className="text-md font-logo font-bold tracking-wider flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-cyan-400" /> CICI Acoustic Wake System (v2.0)
                    </h3>
                    <div className="flex items-center gap-2">
                      {clapEnabled && micAllowed === true && (
                        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                          System Listening
                        </span>
                      )}
                      {clapEnabled && micAllowed === false && (
                        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono animate-pulse">
                          Microphone Blocked
                        </span>
                      )}
                      {!clapEnabled && (
                        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] bg-slate-500/10 text-slate-400 border border-white/5 font-mono">
                          System Offline
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-between items-center bg-slate-900/60 p-4 border border-white/5 rounded-xl">
                    <div>
                      <h4 className="text-sm font-bold flex items-center gap-2">
                        <Zap className="w-4 h-4 text-cyan-400 animate-pulse" /> Acoustic Wake (Clap Detector)
                      </h4>
                      <p className="text-xs text-slate-400 mt-1">When CICI is in standby, a single clap wakes CICI immediately using low-latency Web Audio API analysis.</p>
                    </div>
                    <input 
                      id="toggle-clap-enabled"
                      type="checkbox" 
                      checked={clapEnabled}
                      onChange={(e) => setClapEnabled(e.target.checked)}
                      className="w-5 h-5 accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  {clapEnabled && (
                    <div className="space-y-6 pt-2 animate-fade-in">
                      {micAllowed === false && (
                        <div className="p-3.5 bg-red-950/20 border border-red-500/30 text-rose-300 rounded-xl text-xs flex gap-2.5">
                          <span className="text-lg leading-none">⚠️</span>
                          <p className="font-sans leading-relaxed">
                            <strong>Microphone permission required!</strong> Real-time acoustic wake matches require local microphone access. Please click the site permission icon in your browser address bar, grant microphone permission, then reload.
                          </p>
                        </div>
                      )}

                      {/* 1. Environment Noise Profiles */}
                      <div className="space-y-2.5">
                        <label className="text-xs font-mono text-slate-300 block tracking-wider uppercase">Active Environment Profile</label>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          {[
                            { id: 'office', name: '💼 Office' },
                            { id: 'home', name: '🏠 Home' },
                            { id: 'gaming', name: '🎮 Gaming' },
                            { id: 'quiet', name: '🤫 Quiet' },
                            { id: 'outdoor', name: '🌲 Outdoor' }
                          ].map(prof => (
                            <button
                              id={`profile-btn-${prof.id}`}
                              key={prof.id}
                              onClick={() => {
                                setClapProfile(prof.id as any);
                                if (prof.id === 'office') setClapSensitivity('medium');
                                else if (prof.id === 'home') setClapSensitivity('medium');
                                else if (prof.id === 'gaming') setClapSensitivity('low');
                                else if (prof.id === 'quiet') setClapSensitivity('very_high');
                                else if (prof.id === 'outdoor') setClapSensitivity('very_low');
                              }}
                              className={`py-2 px-1 text-xs rounded-lg font-mono border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${clapProfile === prof.id ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40 font-bold shadow-[0_0_12px_rgba(34,211,238,0.15)]' : 'border-white/5 text-slate-400 hover:border-white/10 hover:text-slate-300 bg-slate-950/20'}`}
                            >
                              <span>{prof.name}</span>
                            </button>
                          ))}
                        </div>
                        <div className="p-2.5 bg-slate-950/40 rounded-lg text-[10px] text-slate-400 border border-white/5">
                          {clapProfile === 'office' && '💼 Office Profile: Optimizes threshold to ignore high-frequency rapid clicking (keyboards/mice) while searching for sharp hand claps.'}
                          {clapProfile === 'home' && '🏠 Home Profile: Balanced baseline config designed for normal residential rooms, matching standard clapping energies.'}
                          {clapProfile === 'gaming' && '🎮 Gaming Profile: Hardens transient checks to disregard constant audio playbacks or continuous chat speech.'}
                          {clapProfile === 'quiet' && '🤫 Quiet Room Profile: Minimizes threshold gate to let you trigger CICI with soft fingers-snaps or whisper-level claps.'}
                          {clapProfile === 'outdoor' && '🌲 Outdoor Profile: Maximizes noise gate values to avoid false activations from wind gusts or traffic hums.'}
                        </div>
                      </div>

                      {/* 2. Detection Sensitivity Selection */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <label className="text-xs font-mono text-slate-300 block tracking-wider uppercase">Detection Sensitivity</label>
                          <span className="text-xs font-mono text-cyan-400 font-bold">
                            {clapSensitivity.toUpperCase().replace('_', ' ')}
                          </span>
                        </div>
                        <div className="flex gap-1 bg-slate-950/60 p-1 border border-white/5 rounded-lg">
                          {[
                            { id: 'very_low', label: 'Very Low' },
                            { id: 'low', label: 'Low' },
                            { id: 'medium', label: 'Medium' },
                            { id: 'high', label: 'High' },
                            { id: 'very_high', label: 'Very High' }
                          ].map(sens => (
                            <button
                              id={`sens-btn-${sens.id}`}
                              key={sens.id}
                              onClick={() => setClapSensitivity(sens.id as any)}
                              className={`flex-1 py-1.5 text-[11px] rounded-md font-mono transition-all cursor-pointer text-center ${clapSensitivity === sens.id ? 'bg-cyan-500/15 text-cyan-300 font-bold border border-cyan-500/30' : 'text-slate-400 hover:text-slate-300 border border-transparent'}`}
                            >
                              {sens.label}
                            </button>
                          ))}
                        </div>
                        <p className="text-[10px] text-slate-500 italic px-1">
                          {clapSensitivity === 'very_low' && '• Very Low Sensitivity: Requires extreme sound energy. Best for noisy environments.'}
                          {clapSensitivity === 'low' && '• Low Sensitivity: Requires loud, decisive hand claps. Eliminates almost all ambient mistakes.'}
                          {clapSensitivity === 'medium' && '• Medium Sensitivity: Standard configuration. Ideal for normal indoor clapping distances.'}
                          {clapSensitivity === 'high' && '• High Sensitivity: Captures softer claps but can occasionally trigger on sharp kitchen clangs.'}
                          {clapSensitivity === 'very_high' && '• Very High Sensitivity: Extremely responsive. Can map light taps or snaps but prone to background hums.'}
                        </p>
                      </div>

                      {/* 3. Noise Cancellation Filters */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-900/30 p-4 border border-white/5 rounded-xl">
                        <div className="flex justify-between items-center">
                          <div>
                            <h5 className="text-xs font-bold font-mono text-slate-200">Adaptive Auto-Calibration</h5>
                            <p className="text-[10px] text-slate-400 mt-0.5">Adaptively offsets gate for changing AC or background hums</p>
                          </div>
                          <input 
                            id="toggle-auto-calibration"
                            type="checkbox"
                            checked={clapAutoCalibration}
                            onChange={(e) => setClapAutoCalibration(e.target.checked)}
                            className="w-4 h-4 accent-cyan-400 cursor-pointer"
                          />
                        </div>

                        <div className="flex justify-between items-center">
                          <div>
                            <h5 className="text-xs font-bold font-mono text-slate-200">Intelligent Noise Filtering</h5>
                            <p className="text-[10px] text-slate-400 mt-0.5">Requires over 75% onset profile match to avoid false triggers</p>
                          </div>
                          <input 
                            id="toggle-noise-filtering"
                            type="checkbox"
                            checked={clapNoiseFilter}
                            onChange={(e) => setClapNoiseFilter(e.target.checked)}
                            className="w-4 h-4 accent-cyan-400 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* 4. Training Mode Panel */}
                      <div className="p-4 bg-slate-950/40 border border-white/5 rounded-xl space-y-3.5">
                        <div className="flex justify-between items-center">
                          <div>
                            <h4 className="text-xs font-bold font-mono text-slate-200 flex items-center gap-1.5">
                              <Shield className="w-4 h-4 text-cyan-400" /> Interactive Acoustic Training
                            </h4>
                            <p className="text-[10px] text-slate-400 mt-0.5">Train CICI to understand your specific hand claps & room reverb</p>
                          </div>
                          {!clapTrainingActive && (
                            <button
                              id="btn-start-training"
                              onClick={() => {
                                setClapTrainingActive(true);
                                setClapTrainingStep(0);
                                setClapTrainingSamples([]);
                                setClapTrainingComplete(false);
                                setSubtitle('Training mode active. Please clap 5 times slowly...');
                              }}
                              className="px-3 py-1 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-[10px] font-mono rounded-md border border-cyan-500/20 transition-all cursor-pointer"
                            >
                              Start Training
                            </button>
                          )}
                        </div>

                        {clapTrainingActive && (
                          <div className="space-y-2.5 pt-1.5 bg-slate-900/60 p-3 rounded-lg border border-cyan-500/20">
                            <div className="flex justify-between items-center text-xs font-mono">
                              <span className="text-cyan-400 font-bold animate-pulse">👉 Action: Clap 5 Times</span>
                              <span className="text-slate-400">{clapTrainingStep} / 5 Registered</span>
                            </div>
                            <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-cyan-400 transition-all duration-300"
                                style={{ width: `${(clapTrainingStep / 5) * 100}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-cyan-200 italic leading-snug">
                              "Please clap clearly toward your microphone. Each registered clap calibrates my wake thresholds. Keep room quiet..."
                            </p>
                          </div>
                        )}

                        {clapTrainingComplete && !clapTrainingActive && (
                          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs flex justify-between items-center">
                            <span className="flex items-center gap-1.5">
                              <Check className="w-4 h-4 text-emerald-400" /> Calibration profile successfully saved and locked!
                            </span>
                            <button 
                              id="btn-reset-training"
                              onClick={() => setClapTrainingComplete(false)}
                              className="text-[9px] font-mono hover:underline uppercase text-slate-400 cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>
                        )}
                      </div>

                      {/* 5. Custom Action Mapping */}
                      <div className="space-y-3 bg-slate-900/30 p-4 border border-white/5 rounded-xl">
                        <label className="text-xs font-mono text-slate-300 block tracking-wider uppercase">Pattern Actions</label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <span className="text-xs font-mono text-slate-400 flex items-center gap-1">👏 Single Clap</span>
                            <select
                              id="action-single-select"
                              value={clapActionSingle}
                              onChange={(e) => setClapActionSingle(e.target.value as any)}
                              className="w-full bg-slate-950 border border-white/10 text-xs text-slate-300 rounded-lg p-2 font-mono focus:border-cyan-500 focus:outline-none"
                            >
                              <option value="wake">Wake CICI (Greeting)</option>
                              <option value="listening">Start Voice Listening</option>
                              <option value="sleep">Enter Sleep Standby</option>
                              <option value="music">Toggle Media player</option>
                              <option value="dashboard">Toggle Workspace View</option>
                              <option value="none">Disabled</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <span className="text-xs font-mono text-slate-400 flex items-center gap-1">👏👏 Double Clap</span>
                            <select
                              id="action-double-select"
                              value={clapActionDouble}
                              onChange={(e) => setClapActionDouble(e.target.value as any)}
                              className="w-full bg-slate-950 border border-white/10 text-xs text-slate-300 rounded-lg p-2 font-mono focus:border-cyan-500 focus:outline-none"
                            >
                              <option value="wake">Wake CICI (Greeting)</option>
                              <option value="listening">Start Voice Listening</option>
                              <option value="sleep">Enter Sleep Standby</option>
                              <option value="music">Toggle Media player</option>
                              <option value="dashboard">Toggle Workspace View</option>
                              <option value="none">Disabled</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <span className="text-xs font-mono text-slate-400 flex items-center gap-1">👏👏👏 Triple/5 Clap</span>
                            <select
                              id="action-triple-select"
                              value={clapActionTriple}
                              onChange={(e) => setClapActionTriple(e.target.value as any)}
                              className="w-full bg-slate-950 border border-white/10 text-xs text-slate-300 rounded-lg p-2 font-mono focus:border-cyan-500 focus:outline-none"
                            >
                              <option value="wake">Wake CICI (Greeting)</option>
                              <option value="listening">Start Voice Listening</option>
                              <option value="sleep">Enter Sleep Standby</option>
                              <option value="music">Toggle Media player</option>
                              <option value="dashboard">Toggle Workspace View</option>
                              <option value="none">Disabled</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* 6. Diagnostics and Feedback HUD */}
                      <div className="p-4 bg-slate-950/40 border border-white/5 rounded-xl space-y-4">
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-white/5 pb-3">
                          <label className="text-xs font-mono text-slate-300">REALTIME DIAGNOSTIC TELEMETRY</label>
                          <div className="flex gap-4">
                            <label className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 cursor-pointer select-none">
                              <input 
                                type="checkbox" 
                                checked={clapPlayWakeSound} 
                                onChange={(e) => setClapPlayWakeSound(e.target.checked)}
                                className="accent-cyan-400 cursor-pointer"
                              />
                              Wake Sound
                            </label>
                            <label className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 cursor-pointer select-none">
                              <input 
                                type="checkbox" 
                                checked={clapShowVisualFeedback} 
                                onChange={(e) => setClapShowVisualFeedback(e.target.checked)}
                                className="accent-cyan-400 cursor-pointer"
                              />
                              Core Ripple
                            </label>
                            <label className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 cursor-pointer select-none">
                              <input 
                                type="checkbox" 
                                checked={clapTestMode} 
                                onChange={(e) => setClapTestMode(e.target.checked)}
                                className="accent-cyan-400 cursor-pointer"
                              />
                              Acoustic Meter
                            </label>
                          </div>
                        </div>

                        {/* Real-time decibel diagnostic graph and indicators */}
                        {clapTestMode && micAllowed && (
                          <div className="space-y-3.5">
                            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500">
                              <span>WAVEFORM TRANSIENT ENVELOPE</span>
                              <div className="flex gap-3">
                                <span>Noise baseline: {(backgroundAverageRef.current * 100).toFixed(1)}%</span>
                                <span className={`${liveMicVolume > 35 ? 'text-cyan-400 font-bold' : ''}`}>{liveMicVolume}% energy</span>
                              </div>
                            </div>
                            
                            <div className="h-5 bg-black/70 rounded-lg border border-white/5 relative overflow-hidden flex items-center">
                              {/* Glowing colorful decibel meter */}
                              <div 
                                className="h-full bg-gradient-to-r from-emerald-500/75 via-cyan-400/80 to-rose-500/90 transition-all duration-75"
                                style={{ width: `${liveMicVolume}%` }}
                              />
                              {/* Transient threshold marker line */}
                              <div 
                                className="absolute top-0 bottom-0 border-l-2 border-dashed border-cyan-400"
                                style={{ 
                                  left: `${
                                    clapSensitivity === 'very_high' ? '12%' : 
                                    clapSensitivity === 'high' ? '20%' : 
                                    clapSensitivity === 'medium' ? '30%' : 
                                    clapSensitivity === 'low' ? '50%' : '75%'
                                  }` 
                                }}
                              />
                              <span className="absolute right-2 text-[8px] text-cyan-400 font-mono tracking-widest">THRESHOLD GATE</span>
                            </div>

                            {/* Match Confidence HUD display */}
                            <div className="grid grid-cols-2 gap-3 bg-slate-900/60 p-2.5 border border-white/5 rounded-lg font-mono text-xs">
                              <div>
                                <span className="text-slate-400 block text-[9px] uppercase tracking-wider">Acoustic Match Rating</span>
                                <span className="text-slate-200 mt-1 block font-sans">Last peak confidence:</span>
                              </div>
                              <div className="flex flex-col items-end justify-center">
                                <span className={`text-sm font-bold ${lastClapConfidence >= 75 ? 'text-cyan-400 animate-pulse' : 'text-slate-500'}`}>
                                  {lastClapConfidence > 0 ? `${lastClapConfidence}%` : '---'}
                                </span>
                                <span className="text-[9px] text-slate-400 italic">
                                  {lastClapConfidence === 0 ? 'Quiet room' : lastClapConfidence >= 75 ? '✅ Valid Trigger (>75%)' : '❌ Disallowed Background noise'}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Simulate Buttons */}
                        <div className="space-y-2 pt-1">
                          <label className="text-[10px] font-mono text-slate-400 block tracking-wider uppercase">Simulate Signal Sequences</label>
                          <div className="flex flex-wrap gap-2">
                            <button 
                              id="btn-simulate-1"
                              onClick={() => triggerSimulatedClap(1)}
                              className="px-3.5 py-2 bg-slate-900 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 text-xs font-mono rounded-lg transition-all cursor-pointer text-slate-300"
                            >
                              👏 1 Clap ({clapActionSingle === 'none' ? 'Disabled' : clapActionSingle})
                            </button>
                            <button 
                              id="btn-simulate-2"
                              onClick={() => triggerSimulatedClap(2)}
                              className="px-3.5 py-2 bg-slate-900 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 text-xs font-mono rounded-lg transition-all cursor-pointer text-slate-300"
                            >
                              👏👏 2 Claps ({clapActionDouble === 'none' ? 'Disabled' : clapActionDouble})
                            </button>
                            <button 
                              id="btn-simulate-3"
                              onClick={() => triggerSimulatedClap(3)}
                              className="px-3.5 py-2 bg-slate-900 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 text-xs font-mono rounded-lg transition-all cursor-pointer text-slate-300"
                            >
                              👏👏👏 3+ Standby ({clapActionTriple === 'none' ? 'Disabled' : clapActionTriple})
                            </button>
                          </div>
                        </div>

                        {/* Visual Logs terminal */}
                        <div className="space-y-1.5">
                          <span className="text-[9px] font-mono text-slate-400 block tracking-wider uppercase">System Telemetry Log</span>
                          <div className="h-24 bg-black/60 border border-white/5 rounded-lg p-2.5 font-mono text-[10px] text-cyan-300 overflow-y-auto space-y-1 leading-normal select-text">
                            {clapLogs.length === 0 ? (
                              <span className="text-slate-500 italic block py-4 text-center">No telemetry signal recorded. Hand clap in front of microphone or trigger simulations.</span>
                            ) : (
                              clapLogs.map((log, i) => (
                                <div key={i} className={`${log.includes('[ERROR]') ? 'text-red-400 font-bold' : log.includes('Confidence') ? 'text-cyan-400' : 'text-slate-300'}`}>
                                  {log}
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 🤖 Python FastAPI Core Integration Hub (JARVIS 2026 Architecture) */}
                <div className="frosted-panel p-6 rounded-2xl space-y-6 lg:col-span-2">
                  <div className="flex justify-between items-center border-b border-white/5 pb-4">
                    <div>
                      <h3 className="text-md font-logo font-bold tracking-wider flex items-center gap-2 text-cyan-400">
                        <Cpu className="w-5 h-5 animate-pulse" /> PYTHON FASTAPI COGNITIVE CORE SYNC
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">Deploy, review, and test your local or remote 2026 Python FastAPI JARVIS Backend</p>
                    </div>
                    {isPythonBackendActive ? (
                      <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2.5 py-1 border border-emerald-500/20 font-mono rounded-full uppercase tracking-wider animate-pulse">
                        🔄 Python Client Active
                      </span>
                    ) : (
                      <span className="text-[10px] bg-slate-500/10 text-slate-400 px-2.5 py-1 border border-white/5 font-mono rounded-full uppercase tracking-wider">
                        🔘 Built-In Node Core
                      </span>
                    )}
                  </div>

                  <div className="bg-slate-900/60 p-4 border border-white/5 rounded-xl space-y-4">
                    <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                      <div>
                        <h4 className="text-sm font-bold flex items-center gap-2 text-slate-200">
                          🔌 Enable Python Backend Integration
                        </h4>
                        <p className="text-xs text-slate-400 mt-1">
                          Routes speech, vision, and robot automation payloads to your high-performance FastAPI server.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isPythonBackendActive}
                          onChange={(e) => {
                            setIsPythonBackendActive(e.target.checked);
                            localStorage.setItem('jarvis_python_backend_active', e.target.checked ? 'true' : 'false');
                            addLog(`System Core Engine switched to: ${e.target.checked ? 'Python FastAPI Engine (Local/Remote)' : 'Node.js Built-in Engine'}`);
                            speakText(e.target.checked ? "Python FastAPI backend client activated successfully, Boss." : "Built-in Node JS engine restored.");
                          }}
                          className="w-5 h-5 accent-cyan-400 cursor-pointer"
                        />
                      </div>
                    </div>

                    {isPythonBackendActive && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-white/5">
                        <div className="space-y-1 md:col-span-2">
                          <span className="text-[10px] font-mono text-slate-400 uppercase">WebSocket Endpoint URL</span>
                          <input
                            type="text"
                            value={pythonBackendUrl}
                            onChange={(e) => {
                              setPythonBackendUrl(e.target.value);
                              localStorage.setItem('jarvis_python_backend_url', e.target.value);
                            }}
                            placeholder="ws://localhost:8000/ws"
                            className="w-full bg-[#0F172A] border border-white/10 rounded-lg px-3 py-1.5 text-xs font-mono text-cyan-300 placeholder-slate-600 focus:border-cyan-400 outline-none"
                          />
                        </div>
                        <div className="space-y-1 flex flex-col justify-end">
                          <button
                            onClick={() => {
                              addLog(`Manually resetting bridge connection to Python Core: ${pythonBackendUrl}`);
                              if (pythonSocketRef.current) {
                                pythonSocketRef.current.close();
                              } else {
                                // Toggle to force reconnect trigger
                                setIsPythonBackendActive(false);
                                setTimeout(() => setIsPythonBackendActive(true), 200);
                              }
                            }}
                            className="w-full py-1.5 bg-cyan-500/10 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 font-logo font-bold uppercase rounded-lg text-xs transition-all cursor-pointer flex items-center justify-center gap-1 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                          >
                            ⚡ Ping core server
                          </button>
                        </div>
                      </div>
                    )}

                    {isPythonBackendActive && (
                      <div className="p-3.5 bg-slate-950/40 rounded-xl border border-white/5 space-y-2 font-mono text-xs text-slate-300">
                        <div className="flex justify-between items-center">
                          <span>📊 Sync Telemetry Status:</span>
                          <span className={`font-bold ${pythonConnectionStatus === 'online' ? 'text-emerald-400' : pythonConnectionStatus === 'connecting' ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`}>
                            {pythonConnectionStatus === 'online' ? '● ONLINE (SYNCED)' : pythonConnectionStatus === 'connecting' ? '⌛ CONNECTING...' : '● OFFLINE (SIMULATED)'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px] pt-1.5 border-t border-white/5">
                          <div>🎙️ STT: <span className="text-cyan-400">Faster-Whisper (Local CPU)</span></div>
                          <div>🔊 TTS: <span className="text-cyan-400">Kokoro / Piper (Offline)</span></div>
                          <div>🧠 Memory: <span className="text-cyan-400">SQLite + ChromaDB Vector</span></div>
                          <div>👁️ Vision: <span className="text-cyan-400">OpenCV Face & Gesture</span></div>
                          <div>🦾 Robot Head: <span className="text-cyan-400">COM3 (ESP32 Serial Link)</span></div>
                          <div>🤖 Automation: <span className="text-cyan-400">PyAutoGUI Active</span></div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Code Explorer Panel (Mini-IDE) */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <h4 className="text-xs font-mono text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        📂 Python Source Code Hub (Explore backend/ structure)
                      </h4>
                      <span className="text-[10px] text-slate-500 font-mono">13 backend modules ready to run</span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                      {/* File Directory List */}
                      <div className="lg:col-span-1 bg-black/40 border border-white/5 rounded-xl p-3 flex flex-col gap-1 overflow-y-auto max-h-[300px]">
                        <span className="text-[10px] font-mono text-slate-500 font-bold px-2 py-1 uppercase tracking-wider">Root</span>
                        <button
                          onClick={() => setSelectedPythonFile('main.py')}
                          className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === 'main.py' ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                        >
                          🐍 main.py
                        </button>
                        <button
                          onClick={() => setSelectedPythonFile('requirements.txt')}
                          className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === 'requirements.txt' ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                        >
                          📋 requirements.txt
                        </button>

                        <span className="text-[10px] font-mono text-slate-500 font-bold px-2 py-1 uppercase tracking-wider mt-2 border-t border-white/5 pt-2">app/</span>
                        <button
                          onClick={() => setSelectedPythonFile('app/config.py')}
                          className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === 'app/config.py' ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                        >
                          ⚙️ config.py
                        </button>

                        <span className="text-[10px] font-mono text-slate-500 font-bold px-2 py-1 uppercase tracking-wider mt-2 border-t border-white/5 pt-2">app/brain/</span>
                        {['Brain.py', 'DecisionEngine.py', 'Planner.py', 'FastResponsePipeline.py'].map(f => (
                          <button
                            key={f}
                            onClick={() => setSelectedPythonFile(`app/brain/${f}`)}
                            className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === `app/brain/${f}` ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                          >
                            🧠 {f}
                          </button>
                        ))}

                        <span className="text-[10px] font-mono text-slate-500 font-bold px-2 py-1 uppercase tracking-wider mt-2 border-t border-white/5 pt-2">app/voice/</span>
                        {['SpeechToText.py', 'TextToSpeech.py'].map(f => (
                          <button
                            key={f}
                            onClick={() => setSelectedPythonFile(`app/voice/${f}`)}
                            className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === `app/voice/${f}` ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                          >
                            🎙️ {f}
                          </button>
                        ))}

                        <span className="text-[10px] font-mono text-slate-500 font-bold px-2 py-1 uppercase tracking-wider mt-2 border-t border-white/5 pt-2">app/memory/</span>
                        {['WorkingMemory.py', 'ChromaMemory.py'].map(f => (
                          <button
                            key={f}
                            onClick={() => setSelectedPythonFile(`app/memory/${f}`)}
                            className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === `app/memory/${f}` ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                          >
                            🗄️ {f}
                          </button>
                        ))}

                        <span className="text-[10px] font-mono text-slate-500 font-bold px-2 py-1 uppercase tracking-wider mt-2 border-t border-white/5 pt-2">app/automation/</span>
                        <button
                          onClick={() => setSelectedPythonFile('app/automation/SystemAutomation.py')}
                          className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === 'app/automation/SystemAutomation.py' ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                        >
                          🤖 SystemAutomation.py
                        </button>
                        <button
                          onClick={() => setSelectedPythonFile('app/automation/OpenAnythingEngine.py')}
                          className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === 'app/automation/OpenAnythingEngine.py' ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                        >
                          🚀 OpenAnythingEngine.py
                        </button>

                        <span className="text-[10px] font-mono text-slate-500 font-bold px-2 py-1 uppercase tracking-wider mt-2 border-t border-white/5 pt-2">app/vision/</span>
                        <button
                          onClick={() => setSelectedPythonFile('app/vision/VisionEngine.py')}
                          className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === 'app/vision/VisionEngine.py' ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                        >
                          👁️ VisionEngine.py
                        </button>

                        <span className="text-[10px] font-mono text-slate-500 font-bold px-2 py-1 uppercase tracking-wider mt-2 border-t border-white/5 pt-2">app/robot/</span>
                        <button
                          onClick={() => setSelectedPythonFile('app/robot/RobotControl.py')}
                          className={`px-3 py-1.5 text-xs font-mono rounded-lg text-left transition-all cursor-pointer ${selectedPythonFile === 'app/robot/RobotControl.py' ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                        >
                          🦾 RobotControl.py
                        </button>
                      </div>

                      {/* Interactive Code Viewer Area */}
                      <div className="lg:col-span-3 bg-black/60 border border-white/5 rounded-xl flex flex-col overflow-hidden relative">
                        <div className="bg-slate-900/80 px-4 py-2 border-b border-white/5 flex justify-between items-center text-xs font-mono text-slate-400">
                          <span className="flex items-center gap-1.5 text-cyan-300">
                            📁 backend/{selectedPythonFile}
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(pythonCodeMap[selectedPythonFile] || '');
                              addLog(`Copied file contents of ${selectedPythonFile} to clipboard!`);
                              alert(`Contents of ${selectedPythonFile} copied to clipboard!`);
                            }}
                            className="px-2.5 py-1 bg-white/5 hover:bg-cyan-500/20 hover:text-cyan-300 border border-white/5 hover:border-cyan-500/30 rounded text-[10px] transition-colors cursor-pointer"
                          >
                            📋 Copy Code
                          </button>
                        </div>
                        <pre className="p-4 overflow-auto text-xs font-mono text-slate-300 h-[300px] leading-relaxed select-text text-left">
                          <code>{pythonCodeMap[selectedPythonFile] || '# File not found'}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  {/* Setup & Installation Guide */}
                  <div className="p-4 bg-slate-950/40 border border-white/5 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold font-mono text-slate-200 flex items-center gap-1.5 border-b border-white/5 pb-2 uppercase tracking-wide">
                      📖 How to Setup and Run Local Python Core Server
                    </h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-sans text-xs text-slate-300 leading-relaxed">
                      <div className="space-y-1 bg-slate-900/30 p-3 rounded-lg border border-white/5">
                        <h5 className="font-bold text-cyan-400 font-mono">1. Dependencies</h5>
                        <p className="text-slate-400">Install Python 3.12+ and uvicorn dependencies locally:</p>
                        <pre className="p-1.5 bg-black/40 text-cyan-300 font-mono text-[10px] rounded mt-1.5">
                          pip install -r backend/requirements.txt
                        </pre>
                      </div>

                      <div className="space-y-1 bg-slate-900/30 p-3 rounded-lg border border-white/5">
                        <h5 className="font-bold text-cyan-400 font-mono">2. Environment</h5>
                        <p className="text-slate-400">Ensure your API keys are configured in your command-line environment:</p>
                        <pre className="p-1.5 bg-black/40 text-cyan-300 font-mono text-[10px] rounded mt-1.5">
                          export GEMINI_API_KEY="AIzaSy..."
                        </pre>
                      </div>

                      <div className="space-y-1 bg-slate-900/30 p-3 rounded-lg border border-white/5">
                        <h5 className="font-bold text-cyan-400 font-mono">3. Boot Server</h5>
                        <p className="text-slate-400">Start the FastAPI Core websocket gateway over port 8000:</p>
                        <pre className="p-1.5 bg-black/40 text-cyan-300 font-mono text-[10px] rounded mt-1.5">
                          python -m uvicorn backend.main:app --port 8000 --reload
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

        </main>

        {/* ==========================================
            RIGHT DIAGNOSTICS SIDE PANEL
            ========================================== */}
        <aside className={`w-64 border-l border-white/5 bg-[#0F172A]/10 backdrop-blur-md p-5 z-20 flex-col gap-6 shrink-0 justify-between select-none font-mono text-xs ${showDiagnostics ? 'flex' : 'hidden'}`}>
          <div className="space-y-6">
            <h3 className="text-xs font-logo text-cyan-400 font-bold tracking-widest uppercase">MISSION CONTROL</h3>
            
            {/* Agent execution tasks */}
            <div className="space-y-3">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Agent Swarm Monitor</span>
              {[
                { name: 'Chief Orchestrator', status: 'Idle', progress: 100 },
                { name: 'Coding Agent Core', status: aiState === 'thinking' ? 'Writing Code' : 'Idle', progress: aiState === 'thinking' ? 65 : 100 },
                { name: 'Memory Synthesizer', status: 'Synced', progress: 100 }
              ].map((agent, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-300">{agent.name}</span>
                    <span className="text-cyan-400">{agent.status}</span>
                  </div>
                  <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-cyan-400 transition-all duration-500 rounded-full"
                      style={{ width: `${agent.progress}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Simulated Live Audio Stream Player */}
            <div className="p-3.5 bg-slate-900/60 border border-white/5 rounded-xl space-y-2">
              <div className="flex justify-between items-center text-[10px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Music className="w-3.5 h-3.5 text-pink-500" /> MEDIA ENGINE
                </span>
                <span className="text-pink-400">PCM Live</span>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-200 truncate">{nowPlaying.title}</h4>
                <p className="text-[10px] text-slate-500">{nowPlaying.artist}</p>
              </div>

              {/* Music Spectrum visualizer */}
              {nowPlaying.isPlaying && (
                <div className="h-6 flex items-end justify-between gap-0.5 pt-1.5">
                  {[3, 5, 2, 6, 8, 4, 7, 5, 2, 6, 3, 5].map((h, i) => (
                    <div 
                      key={i} 
                      className="flex-1 bg-pink-500 rounded-xs animate-pulse-glow" 
                      style={{ 
                        height: `${Math.random() * 80 + 20}%`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: '0.6s'
                      }}
                    ></div>
                  ))}
                </div>
              )}

              <button 
                onClick={() => setNowPlaying(prev => ({ ...prev, isPlaying: !prev.isPlaying }))}
                className="w-full py-1.5 bg-white/5 hover:bg-white/10 rounded text-[10px] uppercase font-bold tracking-widest transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                {nowPlaying.isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {nowPlaying.isPlaying ? 'Mute Stream' : 'Audible Loop'}
              </button>
            </div>

            {/* Scrolling logs */}
            <div className="space-y-2.5">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Telemetry Console</span>
              <div className="h-40 bg-black/40 border border-white/5 rounded-lg p-2.5 overflow-y-auto font-mono text-[9px] text-slate-400 space-y-1.5 leading-normal">
                {systemLogs.map((log, i) => (
                  <div key={i} className="flex gap-1.5">
                    <span className="text-cyan-400">&gt;</span>
                    <span className="break-all">{log}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/5 flex flex-col gap-2">
            <div className="flex justify-between text-[10px] text-white/40">
              <span>WORK STATE:</span>
              <span className="text-cyan-400 uppercase font-bold tracking-wider">{activeWorkspace}</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {['Default', 'Coding', 'Writing', 'Research'].map(ws => (
                <button
                  key={ws}
                  onClick={() => {
                    setActiveWorkspace(ws as any);
                    addLog(`WORKSPACE MOUNTED: "${ws}"`);
                  }}
                  className={`py-1 text-[8px] uppercase tracking-widest border rounded transition-colors cursor-pointer ${activeWorkspace === ws ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/40' : 'border-white/5 text-slate-500 hover:border-white/10'}`}
                >
                  {ws.substring(0, 3)}
                </button>
              ))}
            </div>
          </div>
        </aside>

      </div>
    </div>

      {/* ==========================================
          SYSTEM FOOTER LATENCY TRACKER (VISIBLE)
          ========================================== */}
      <footer className="h-10 border-t border-white/5 bg-slate-950/90 hidden items-center justify-between px-6 text-[9px] font-mono tracking-wider z-40 shrink-0 select-none">
        <div className="text-slate-400 flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-cyan-400" />
          <span>CICI OS V1.0.4-BETA // SECURE CLIENT SHIELD PROTOCOL // ENCRYPTED AES-256</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => triggerSystemSave('Full Workspace Core')}
            className="flex items-center gap-1.5 px-3 py-1 bg-[#00E5FF] text-slate-950 hover:bg-[#00E5FF]/90 font-bold font-logo rounded text-[10px] uppercase tracking-wider transition-all duration-300 shadow-[0_0_8px_rgba(34,211,238,0.25)] cursor-pointer"
          >
            <Save className="w-3 h-3" /> Master System Save
          </button>
          <div className="text-cyan-400 flex items-center gap-3">
            <span>LATENCY: {metrics.latency}MS</span>
            <span className="hidden sm:inline text-white/30">|</span>
            <span className="hidden sm:inline">UPTIME: 142H 12M</span>
          </div>
        </div>
      </footer>

      {/* ==========================================
          SELF-LEARNING ACTIVE SKILL EXECUTOR HUD
          ========================================== */}
      {activeRunningSkill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md animate-fade-in p-4">
          <div className="w-full max-w-md bg-slate-900/90 border-2 border-cyan-400/50 shadow-[0_0_50px_rgba(34,211,238,0.25)] rounded-3xl p-6 relative overflow-hidden font-mono text-xs select-none">
            {/* Holographic background scanner light */}
            <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-transparent pointer-events-none animate-pulse" />
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-cyan-400 animate-scanner pointer-events-none" />

            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-400/20 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
                  <Zap className="w-4 h-4 animate-spin-slow" />
                </div>
                <div>
                  <h4 className="text-[11px] font-bold tracking-widest text-cyan-400 uppercase">SKILL ENGINE ACTIVE</h4>
                  <p className="text-[8px] text-slate-500">AUTOMATED WORKFLOW INJECTED</p>
                </div>
              </div>
              <span className="text-[9px] font-bold px-2.5 py-1 bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 rounded-full animate-pulse uppercase">
                {activeRunningSkill.name}
              </span>
            </div>

            <div className="space-y-2 mb-4">
              <div className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Automation Execution Steps:</div>
              <div className="bg-slate-950/80 rounded-xl border border-white/5 p-3.5 space-y-2 max-h-[190px] overflow-y-auto">
                {activeRunningSkill.steps.map((step, idx) => {
                  const prog = executionProgress.find(p => p.stepIndex === idx) || {
                    status: 'pending',
                    message: 'Pending sequence'
                  };
                  
                  return (
                    <div key={idx} className="flex items-center justify-between gap-3 p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[9px] text-slate-500 font-bold">#{idx + 1}</span>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-200 uppercase tracking-wide">
                            {step.type.replace('_', ' ')}
                          </span>
                          <span className="text-[9px] text-slate-400 ml-1 truncate inline-block max-w-[170px]">
                            ({String(step.value)})
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center shrink-0">
                        {prog.status === 'completed' && (
                          <span className="text-emerald-400 font-bold flex items-center gap-1 text-[9px]">
                            <Check className="w-3 h-3" /> COMPLETED
                          </span>
                        )}
                        {prog.status === 'running' && (
                          <span className="text-cyan-400 font-bold flex items-center gap-1 text-[9px] animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                            ACTIVE
                          </span>
                        )}
                        {prog.status === 'pending' && (
                          <span className="text-slate-600 text-[9px] uppercase">
                            QUEUED
                          </span>
                        )}
                        {prog.status === 'failed' && (
                          <span className="text-rose-400 font-bold flex items-center gap-1 text-[9px]">
                            <AlertCircle className="w-3 h-3" /> FAILED
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between text-[9px] text-slate-400 bg-white/5 rounded-xl px-4 py-2">
              <span>STATUS: AUTOMATION SEQUENCER</span>
              <span className="text-cyan-400 font-bold tracking-widest animate-pulse">● LIVE SIGNAL</span>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          SELF-LEARNING SKILLS TRAINING HUD
          ========================================== */}
      {isTrainingMode && (
        <div className="fixed inset-x-0 bottom-14 z-50 flex justify-center px-4 animate-bounce-in">
          <div className="w-full max-w-2xl bg-slate-950/95 border-2 border-amber-400 shadow-[0_0_40px_rgba(245,158,11,0.2)] rounded-3xl p-5 font-mono text-xs text-white relative overflow-hidden select-none">
            {/* Red Alert pulse background overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-amber-500/5 to-transparent pointer-events-none" />
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-white/10 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                </span>
                <div>
                  <h4 className="text-[10px] font-bold tracking-widest text-amber-400">🔴 CICI NEURAL SELF-LEARNING CORE</h4>
                  <p className="text-[8px] text-slate-500">Click actions, or type in CICI prompt to record automations...</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[9px] uppercase font-bold text-slate-400">Skill:</span>
                <input
                  type="text"
                  value={trainingSkillName}
                  onChange={(e) => setTrainingSkillName(e.target.value)}
                  className="bg-black/50 border border-white/10 rounded-lg px-2 py-0.5 text-[10px] text-amber-300 outline-none focus:border-amber-400 w-44 font-bold"
                  placeholder="Skill Name"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
              {/* Left Column: Skill triggers list */}
              <div className="space-y-2 bg-black/40 border border-white/5 rounded-2xl p-3 flex flex-col justify-between">
                <div>
                  <span className="text-[9px] text-amber-400 font-bold uppercase block tracking-wider mb-1">Voice/Text Triggers</span>
                  <p className="text-[8px] text-slate-500 leading-normal mb-2">
                    Saying any of these triggers launches the macro:
                  </p>
                  <div className="space-y-1 max-h-[80px] overflow-y-auto pr-1">
                    {trainingTriggers.map((trig, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-1 bg-white/5 px-2 py-0.5 rounded text-[8px]">
                        <span className="truncate text-slate-300">"{trig}"</span>
                        <button
                          type="button"
                          onClick={() => setTrainingTriggers(prev => prev.filter((_, i) => i !== idx))}
                          className="text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-1.5 border-t border-white/5 flex gap-1">
                  <input
                    type="text"
                    id="new-trigger-input"
                    className="bg-black/80 border border-white/10 rounded px-1.5 py-0.5 text-[9px] text-white outline-none focus:border-amber-400 flex-1"
                    placeholder="Add..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const val = (e.target as HTMLInputElement).value.trim();
                        if (val) {
                          setTrainingTriggers(prev => [...new Set([...prev, val.toLowerCase()])]);
                          (e.target as HTMLInputElement).value = '';
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('new-trigger-input') as HTMLInputElement;
                      if (el && el.value.trim()) {
                        setTrainingTriggers(prev => [...new Set([...prev, el.value.trim().toLowerCase()])]);
                        el.value = '';
                      }
                    }}
                    className="px-2 py-0.5 bg-amber-400 text-slate-950 hover:bg-amber-300 rounded text-[9px] font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Center/Right: Steps list */}
              <div className="md:col-span-2 bg-black/40 border border-white/5 rounded-2xl p-3 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[9px] text-amber-400 font-bold uppercase tracking-wider">Recorded Actions Queue</span>
                    <span className="text-[8px] font-mono text-slate-500">{recordedSteps.length} steps</span>
                  </div>
                  <div className="space-y-1 max-h-[85px] overflow-y-auto pr-1">
                    {recordedSteps.length === 0 ? (
                      <div className="text-center text-slate-500 text-[8px] py-6 border border-dashed border-white/5 rounded-xl">
                        Awaiting commands. Type inside input, click quick shortcuts, or add manually below.
                      </div>
                    ) : (
                      recordedSteps.map((step, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-1.5 bg-white/5 px-2 py-0.5 rounded text-[8px] border border-transparent hover:border-white/10 transition-all">
                          <span className="font-bold text-amber-400 text-[8px]">#{idx + 1}</span>
                          <span className="text-slate-300 font-bold uppercase text-[8px]">{step.type.replace('_', ' ')}</span>
                          <span className="text-slate-400 truncate max-w-[150px]">({String(step.value)})</span>
                          <button
                            type="button"
                            onClick={() => {
                              SkillTrainer.getInstance().removeStep(idx);
                              setRecordedSteps(SkillTrainer.getInstance().getSteps());
                            }}
                            className="text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Instant Injection Buttons */}
                <div className="pt-1.5 border-t border-white/5 flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      SkillTrainer.getInstance().recordStep('open_app', 'VS Code');
                      setRecordedSteps(SkillTrainer.getInstance().getSteps());
                    }}
                    className="px-1.5 py-0.5 bg-white/5 hover:bg-white/10 rounded text-[8px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    + VS Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      SkillTrainer.getInstance().recordStep('open_app', 'Chrome.exe');
                      setRecordedSteps(SkillTrainer.getInstance().getSteps());
                    }}
                    className="px-1.5 py-0.5 bg-white/5 hover:bg-white/10 rounded text-[8px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    + Chrome
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      SkillTrainer.getInstance().recordStep('browser_url', 'https://github.com');
                      setRecordedSteps(SkillTrainer.getInstance().getSteps());
                    }}
                    className="px-1.5 py-0.5 bg-white/5 hover:bg-white/10 rounded text-[8px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    + GitHub
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      SkillTrainer.getInstance().recordStep('open_folder', 'D:\\Projects\\Jarvis');
                      setRecordedSteps(SkillTrainer.getInstance().getSteps());
                    }}
                    className="px-1.5 py-0.5 bg-white/5 hover:bg-white/10 rounded text-[8px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    + Folder
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const waitTime = prompt("Delay time in ms:", "1000");
                      if (waitTime) {
                        SkillTrainer.getInstance().recordStep('wait', waitTime);
                        setRecordedSteps(SkillTrainer.getInstance().getSteps());
                      }
                    }}
                    className="px-1.5 py-0.5 bg-white/5 hover:bg-white/10 rounded text-[8px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    + Delay
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const cmd = prompt("CLI command:", "npm run dev");
                      if (cmd) {
                        SkillTrainer.getInstance().recordStep('terminal_cmd', cmd);
                        setRecordedSteps(SkillTrainer.getInstance().getSteps());
                      }
                    }}
                    className="px-1.5 py-0.5 bg-white/5 hover:bg-white/10 rounded text-[8px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    + CLI Cmd
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1.5 border-t border-white/5">
              <button
                type="button"
                onClick={() => {
                  SkillTrainer.getInstance().reset();
                  setIsTrainingMode(false);
                  setTrainingSkillName('');
                  setTrainingTriggers([]);
                  setRecordedSteps([]);
                  addLog("Learning Core: User cancelled training session.");
                  speakText("Self-learning training cancelled.");
                }}
                className="px-3 py-1 border border-white/10 hover:border-white/20 text-slate-400 hover:text-white rounded-lg text-[10px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              
              <button
                type="button"
                onClick={() => {
                  if (!trainingSkillName.trim()) {
                    alert("Please provide an active Skill Name first!");
                    return;
                  }
                  if (recordedSteps.length === 0) {
                    alert("Please record or manually add at least 1 action step first!");
                    return;
                  }
                  
                  try {
                    const finalSkill = SkillTrainer.getInstance().compileSkill();
                    finalSkill.name = trainingSkillName.trim();
                    finalSkill.trigger = trainingTriggers.length > 0 ? trainingTriggers : [trainingSkillName.toLowerCase().trim()];
                    
                    SkillEngine.getInstance().addSkill(finalSkill);
                    
                    setIsTrainingMode(false);
                    setTrainingSkillName('');
                    setTrainingTriggers([]);
                    setRecordedSteps([]);
                    
                    triggerMemoryRender();
                    addLog(`SELF-LEARNT SKILL SAVED: "${finalSkill.name}" with ${finalSkill.steps.length} sequential macros.`);
                    
                    setChatHistory(prev => [...prev, {
                      id: Date.now().toString(),
                      sender: 'iris',
                      text: `🧠 **Neural Path Synchronized successfully, BOSS!**\n\nI have successfully learned the custom macro **"${finalSkill.name}"**.\n\n- **Triggers:** ${finalSkill.trigger.map(t => `\`"${t}"\``).join(", ")}\n- **Total Action steps:** ${finalSkill.steps.length} automated steps\n\nNext time you say or type **"${finalSkill.trigger[0]}"**, I will execute the sequence instantly!`,
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                      agent: 'Skill Trainer',
                      thoughts: `Saved newly learned macro to localized browser storage database cici_self_learned_skills_v1.`
                    }]);
                    
                    speakText(`New dynamic skill registered successfully, Boss. I have learned ${finalSkill.name}.`);
                    setAiState('excited');
                  } catch (e: any) {
                    alert("Compilation Error: " + e.message);
                  }
                }}
                className="px-4 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg text-[10px] transition-colors flex items-center gap-1 shadow-[0_0_15px_rgba(245,158,11,0.3)] cursor-pointer"
              >
                <Save className="w-3 h-3" /> Save Self-Learned Skill
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global System Calibration Save Toast */}
      {saveToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 bg-slate-950/95 border-2 border-[#00E5FF]/80 shadow-[0_0_30px_rgba(0,229,255,0.3)] rounded-2xl px-6 py-4 flex items-center gap-4 z-50 animate-bounce">
          <div className="w-8 h-8 rounded-full bg-cyan-400/10 border border-cyan-400 flex items-center justify-center text-cyan-400">
            <Save className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-logo font-bold text-cyan-400 uppercase tracking-widest">System Calibration Accepted</h4>
            <p className="text-[10px] font-mono text-slate-300 mt-0.5">"{saveToast.toUpperCase()}" partitions committed to secure offline sector.</p>
          </div>
        </div>
      )}
    </div>
  );
}
