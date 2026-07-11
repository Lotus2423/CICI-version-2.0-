export type WSMessageType =
  | 'voice_input'
  | 'text_input'
  | 'camera_frame'
  | 'system_command'
  | 'interrupt'
  | 'ping'
  | 'pong';

export type WSResponseType =
  | 'state_update'
  | 'speech_chunk'
  | 'speech_start'
  | 'speech_end'
  | 'emotion_update'
  | 'automation_event'
  | 'error'
  | 'telemetry'
  | 'system_status'
  | 'status'
  | 'vision_analytics'
  | 'robot_status';

export interface WSCommand {
  type: WSMessageType;
  payload: Record<string, unknown>;
  requestId: string;
  timestamp: number;
}

export interface WSResponse {
  type: WSResponseType;
  payload: Record<string, unknown>;
  requestId: string;
  timestamp: number;
}

export interface VoiceInputPayload {
  audio?: ArrayBuffer;
  text?: string;
  language?: string;
}

export interface TextInputPayload {
  text: string;
  memoryContext?: string;
}

export interface SystemCommandPayload {
  command: string;
  args?: Record<string, unknown>;
}

export interface SpeechChunkPayload {
  text: string;
  isFinal: boolean;
  emotion?: string;
  speed?: number;
}

export interface StateUpdatePayload {
  state: 'idle' | 'listening' | 'thinking' | 'speaking' | 'sleep' | 'error';
  metadata?: Record<string, unknown>;
}

export interface AutomationEventPayload {
  action: 'open_app' | 'open_web' | 'macro' | 'system';
  target: string;
  status: 'triggered' | 'completed' | 'failed';
  details?: Record<string, unknown>;
}

export interface TelemetryPayload {
  cpu: number;
  memory: number;
  battery?: number;
  network?: number;
}

export interface ErrorPayload {
  code: string;
  message: string;
  recoverable: boolean;
}

export interface VisionAnalyticsPayload {
  faces_detected: number;
  primary_user?: string;
  gaze_direction?: string;
  emotion_detected?: string;
  hand_gesture?: string;
}

export interface SystemStatusPayload {
  connected: boolean;
  message: string;
  version?: string;
  agents?: string[];
}