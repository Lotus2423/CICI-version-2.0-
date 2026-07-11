/**
 * Continuous Listening Manager
 * Configures Web Speech recognition to continuously listen, and automatically revives the listener
 * on termination to ensure hands-free operation.
 */

export interface ListeningConfig {
  language: string;
  onResult: (transcript: string, isFinal: boolean) => void;
  onEnd: () => void;
  onError: (error: any) => void;
}

export class ContinuousListeningManager {
  private recognition: any = null;
  private isListeningActive = false;
  private config: ListeningConfig | null = null;
  private restartTimeout: any = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
      }
    }
  }

  public isSupported(): boolean {
    return this.recognition !== null;
  }

  public start(config: ListeningConfig): void {
    if (!this.recognition) return;
    this.config = config;
    this.isListeningActive = true;

    // Clear any previous restart timers
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
    }

    try {
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = config.language;

      this.recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const fullTranscript = finalTranscript || interimTranscript;
        if (fullTranscript && this.config) {
          this.config.onResult(fullTranscript, finalTranscript.length > 0);
        }
      };

      this.recognition.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        if (this.config) {
          this.config.onError(event.error);
        }
      };

      this.recognition.onend = () => {
        if (this.config) {
          this.config.onEnd();
        }

        // Auto restart if continuous listening is supposed to be active
        if (this.isListeningActive) {
          this.restartTimeout = setTimeout(() => {
            if (this.isListeningActive) {
              try {
                this.recognition.start();
              } catch (e) {
                // If already running
              }
            }
          }, 400);
        }
      };

      this.recognition.start();
    } catch (err) {
      console.warn("Could not start continuous speech recognition:", err);
    }
  }

  public stop(): void {
    this.isListeningActive = false;
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
    }
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {}
    }
  }
}
