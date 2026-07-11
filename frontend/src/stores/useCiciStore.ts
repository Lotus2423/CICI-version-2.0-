import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'cici';
  text: string;
  timestamp: string;
  agent?: string;
  thoughts?: string;
  url?: string;
  launcherText?: string;
  isStreaming?: boolean;
}

export interface MemoryNode {
  id: string;
  label: string;
  category: 'preference' | 'style' | 'project' | 'general';
  connectedTo: string[];
}

export interface Skill {
  id: string;
  name: string;
  trigger: string;
  steps: any[];
  createdAt: number;
  useCount: number;
}

export interface SkillStep {
  type: string;
  target?: string;
  action?: string;
  value?: string;
  delay?: number;
}

export interface Settings {
  activeSettingsTab?: string;
  apiKeys: {
    gemini?: string;
    groq?: string;
    nvidia?: string;
  };
  voice: {
    wakeWord: string;
    language: string;
    ttsEngine: string;
    sttModel: string;
    voiceSpeed: number;
    voicePitch: number;
  };
  memory: {
    persistChat: boolean;
    semanticSearch: boolean;
  };
  ui: {
    theme: 'dark' | 'light' | 'system';
    animations: boolean;
    compactMode: boolean;
  };
  startup: {
    autoStart: boolean;
    minimizeToTray: boolean;
    notifications: boolean;
  };
}

export interface TelemetryData {
  cpu: number;
  memory: number;
  battery: number | null;
  network: number | null;
}

export type TabId = 'dashboard' | 'chat' | 'voice' | 'memory' | 'settings';

export type VoiceState = 
  | 'idle' 
  | 'wake_word' 
  | 'vad_listening' 
  | 'stt_streaming' 
  | 'processing' 
  | 'tts_streaming' 
  | 'error';

export interface CiciState {
  activeTab: TabId;
  sidebarCollapsed: boolean;
  isBooting: boolean;
  bootProgress: number;
  bootLog: string[];

  backendStatus: 'disconnected' | 'connecting' | 'connected' | 'error';
  wsConnected: boolean;

  chatHistory: ChatMessage[];
  streamingMessage: string | null;
  isStreaming: boolean;

  voiceState: VoiceState;
  listeningEnabled: boolean;
  wakeWordDetected: boolean;

  settings: Settings;

  telemetry: TelemetryData;

  memories: MemoryNode[];
  skills: Skill[];

  setActiveTab: (tab: TabId) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  addBootLog: (log: string) => void;
  setBootProgress: (progress: number) => void;
  setBooting: (booting: boolean) => void;
  setBackendStatus: (status: 'disconnected' | 'connecting' | 'connected' | 'error') => void;
  setWsConnected: (connected: boolean) => void;
  addMessage: (msg: ChatMessage) => void;
  updateStreamingMessage: (text: string) => void;
  clearStreamingMessage: () => void;
  setVoiceState: (state: VoiceState) => void;
  setListeningEnabled: (enabled: boolean) => void;
  setWakeWordDetected: (detected: boolean) => void;
  setSettings: (settings: Partial<Settings>) => void;
  updateSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  setTelemetry: (telemetry: TelemetryData) => void;
  addMemory: (memory: MemoryNode) => void;
  removeMemory: (id: string) => void;
  addSkill: (skill: Skill) => void;
  removeSkill: (id: string) => void;
  incrementSkillUse: (id: string) => void;
  reset: () => void;
  sendTextCommand: (text: string) => void;
}

const defaultSettings: Settings = {
  activeSettingsTab: 'voice',
  apiKeys: {},
  voice: {
    wakeWord: 'hey cici',
    language: 'en-IN',
    ttsEngine: 'kokoro',
    sttModel: 'faster-whisper',
    voiceSpeed: 1.0,
    voicePitch: 1.0,
  },
  memory: {
    persistChat: true,
    semanticSearch: true,
  },
  ui: {
    theme: 'dark',
    animations: true,
    compactMode: false,
  },
  startup: {
    autoStart: false,
    minimizeToTray: true,
    notifications: true,
  },
};

const initialState = {
  activeTab: 'dashboard' as TabId,
  sidebarCollapsed: false,
  isBooting: true,
  bootProgress: 0,
  bootLog: ['Initializing CICI OS...'],
  backendStatus: 'disconnected' as const,
  wsConnected: false,
  chatHistory: [],
  streamingMessage: null,
  isStreaming: false,
  voiceState: 'idle' as VoiceState,
  listeningEnabled: true,
  wakeWordDetected: false,
  settings: defaultSettings,
  telemetry: { cpu: 0, memory: 0, battery: null, network: null },
  memories: [],
  skills: [],
};

export const useCiciStore = create<CiciState>()(
  persist(
    (set) => ({
      ...initialState,

      setActiveTab: (tab) => set({ activeTab: tab }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      addBootLog: (log) => set((state) => ({ bootLog: [...state.bootLog, log] })),
      setBootProgress: (progress) => set({ bootProgress: Math.min(100, Math.max(0, progress)) }),
      setBooting: (booting) => set({ isBooting: booting }),

      setBackendStatus: (status) => set({ backendStatus: status }),
      setWsConnected: (connected) => set({ wsConnected: connected }),

      addMessage: (msg) => set((state) => ({ chatHistory: [...state.chatHistory, msg] })),
      updateStreamingMessage: (text) => set({ streamingMessage: text, isStreaming: true }),
      clearStreamingMessage: () => set({ streamingMessage: null, isStreaming: false }),

      setVoiceState: (state) => set({ voiceState: state }),
      setListeningEnabled: (enabled) => set({ listeningEnabled: enabled }),
      setWakeWordDetected: (detected) => set({ wakeWordDetected: detected }),

      setSettings: (settings) => set((state) => ({ settings: { ...state.settings, ...settings } })),
      updateSetting: <K extends keyof Settings>(key: K, value: Settings[K]) =>
        set((state) => ({ settings: { ...state.settings, [key]: value } })),

      setTelemetry: (telemetry) => set({ telemetry }),

      addMemory: (memory) => set((state) => ({ memories: [...state.memories, memory] })),
      removeMemory: (id) => set((state) => ({ memories: state.memories.filter((m) => m.id !== id) })),

      addSkill: (skill) => set((state) => ({ skills: [...state.skills, skill] })),
      removeSkill: (id) => set((state) => ({ skills: state.skills.filter((s) => s.id !== id) })),
      incrementSkillUse: (id) => set((state) => ({
        skills: state.skills.map((s) => (s.id === id ? { ...s, useCount: s.useCount + 1 } : s)),
      })),

      reset: () => set(initialState),
      sendTextCommand: (text: string) => {
        // This will be called by the useWebSocket hook to send text commands
        // The actual sending is handled by the useWebSocket hook
        console.log('[Store] sendTextCommand called:', text);
      },
    }),
    {
      name: 'cici-store',
      partialize: (state) => ({
        activeTab: state.activeTab,
        sidebarCollapsed: state.sidebarCollapsed,
        settings: state.settings,
        chatHistory: state.chatHistory.slice(-100),
        memories: state.memories,
        skills: state.skills,
      }),
    }
  )
);

export const CiciProvider = ({ children }: { children: React.ReactNode }) => {
  return children;
};