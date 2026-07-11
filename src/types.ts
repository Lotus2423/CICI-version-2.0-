export interface SkillStep {
  type: 'open_app' | 'open_folder' | 'wait' | 'hotkey' | 'type' | 'press' | 'browser_url' | 'terminal_cmd' | 'system_alert' | 'custom';
  value: string;
}

export interface SelfLearningSkill {
  id: string;
  name: string;
  trigger: string[];
  steps: SkillStep[];
  created?: number;
}

export interface SkillEntry {
  trigger: string;
  action: string;
  importance: number;
}

export interface UserProfileData {
  name: string;
  language: string;
  preferences: Record<string, string>;
}

export interface LongTermFact {
  key: string;
  value: string;
  importance: number;
  timestamp: number;
}

export interface EpisodicEvent {
  id?: string;
  description: string;
  timestamp: number;
  importance: number;
}

export interface WorkingMemoryData {
  currentTask?: string;
  conversation?: string[];
  lastCommand?: string;
  mood: string;
}

export interface SemanticConcept {
  term: string;
  definition: string;
  connections: string[];
}
