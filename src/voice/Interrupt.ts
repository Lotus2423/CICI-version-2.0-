/**
 * Interruption Trigger Module
 * Interrupts CICI's text-to-speech output if she is currently speaking and user speaks or requests manual interruption
 */

export interface InterruptionManagerOptions {
  synth: SpeechSynthesis | null;
  onInterrupt: () => void;
}

export class InterruptionManager {
  private synth: SpeechSynthesis | null = null;
  private onInterrupt: () => void;

  constructor(options: InterruptionManagerOptions) {
    this.synth = options.synth;
    this.onInterrupt = options.onInterrupt;
  }

  /**
   * Evaluates if speech should be interrupted.
   * If CICI is speaking and user input is substantial (like starting to speak or clicking mic), cancel speaking instantly.
   */
  public handleUserSpeechInterrupt(isSpeaking: boolean, transcript: string): boolean {
    if (isSpeaking && transcript && transcript.trim().length > 1) {
      this.triggerCancellation();
      return true;
    }
    return false;
  }

  /**
   * Forcefully cancels any active browser text-to-speech
   */
  public triggerCancellation(): void {
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch (err) {
        console.warn("TTS cancel failed:", err);
      }
    }
    this.onInterrupt();
  }
}
