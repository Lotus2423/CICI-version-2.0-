/**
 * CICI voice and speech system orchestrator.
 * Unifies SpeechCleaner, SpeechQueue, VoiceSelector, EmotionVoice, WakeWord, Interrupt, and ContinuousListening.
 */

import { cleanSpeech } from './SpeechCleaner';
import { selectVoice } from './VoiceSelector';
import { 
  determineEmotionFromText, 
  calculateEmotionIntensity, 
  calculateVoiceVibe,
  CiciEmotion,
  VoiceVibeMetrics 
} from './EmotionVoice';
import { SpeechQueue, QueueItem } from './SpeechQueue';
import { detectWakeWord, extractCommandAfterWakeWord } from './WakeWord';
import { InterruptionManager } from './Interrupt';
import { ContinuousListeningManager, ListeningConfig } from './ContinuousListening';

export class VoiceEngine {
  private synth: SpeechSynthesis | null = typeof window !== 'undefined' ? window.speechSynthesis : null;
  private queue: SpeechQueue;
  private continuousListening: ContinuousListeningManager;
  private interruptManager: InterruptionManager;

  constructor(onInterrupt: () => void) {
    this.queue = new SpeechQueue();
    this.continuousListening = new ContinuousListeningManager();
    this.interruptManager = new InterruptionManager({
      synth: this.synth,
      onInterrupt
    });
  }

  /**
   * Cleans text response to strip emojis, flags, or markdown before feeding into browser speech engine.
   */
  public cleanText(text: string): string {
    return cleanSpeech(text);
  }

  /**
   * Retrieves stable emotional state from text without random fluctuations.
   */
  public getEmotion(text: string): CiciEmotion {
    return determineEmotionFromText(text);
  }

  /**
   * Evaluates text and punctuation density to determine emotional intensity level (30% to 100%).
   */
  public getIntensity(text: string): number {
    return calculateEmotionIntensity(text);
  }

  /**
   * Computes voice settings like speed (rate) and pitch (tone) matching voice feelings (Cute, Flirty, Caring, etc.).
   */
  public getVoiceVibe(text: string, preset: string, baseRate: number, basePitch: number): VoiceVibeMetrics {
    return calculateVoiceVibe(text, preset, baseRate, basePitch);
  }

  /**
   * Automatically picks the highest quality female or male voice matching preference priorities.
   */
  public getBestVoice(
    voices: SpeechSynthesisVoice[],
    selectedName: string | null,
    lang: string,
    gender: 'male' | 'female'
  ): SpeechSynthesisVoice | null {
    return selectVoice(voices, selectedName, lang, gender);
  }

  /**
   * Checks if user transcripts contain wake words.
   */
  public hasWakeWord(transcript: string): boolean {
    return detectWakeWord(transcript);
  }

  /**
   * Trims out wake words to reveal the main user command.
   */
  public getCommandText(transcript: string): string {
    return extractCommandAfterWakeWord(transcript);
  }

  /**
   * Registers a callback to check if speaking or can interrupt.
   */
  public handleInterrupt(isSpeaking: boolean, userTranscript: string): boolean {
    return this.interruptManager.handleUserSpeechInterrupt(isSpeaking, userTranscript);
  }

  /**
   * Stops active voice synthesis.
   */
  public stopSpeaking(): void {
    this.queue.clear();
    this.interruptManager.triggerCancellation();
  }

  /**
   * Continuous Speech recognition controller
   */
  public startListening(config: ListeningConfig): void {
    this.continuousListening.start(config);
  }

  public stopListening(): void {
    this.continuousListening.stop();
  }
}
