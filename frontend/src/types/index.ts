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
  steps: SkillStep[];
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

export interface WSMessage {
  type: string;
  payload?: Record<string, unknown>;
  requestId?: string;
  timestamp?: number;
}

export interface AgentResult {
  success: boolean;
  message: string;
  data: Record<string, any>;
}