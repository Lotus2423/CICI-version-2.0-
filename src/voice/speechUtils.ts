/**
 * Speech Synthesis Helper Utilities Facade
 * Unifies the modularized sub-engines into a single, clean import point
 */

export { selectVoice } from './VoiceSelector';
export { cleanSpeech } from './SpeechCleaner';
export { determineEmotionFromText, calculateEmotionIntensity } from './EmotionVoice';
export { calculateVoiceVibe } from './EmotionVoice';
export type { VoiceVibeMetrics, CiciEmotion } from './EmotionVoice';
export { detectWakeWord, extractCommandAfterWakeWord } from './WakeWord';
export { VoiceEngine } from './VoiceEngine';
export { SpeechQueue } from './SpeechQueue';
export type { QueueItem } from './SpeechQueue';
export { InterruptionManager } from './Interrupt';
export { ContinuousListeningManager } from './ContinuousListening';
