/**
 * Speech Queue Manager
 * Coordinates queued utterances or speech chunks to avoid stuttering and audio overlap bugs
 */

export interface QueueItem {
  id: string;
  text: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

export class SpeechQueue {
  private queue: QueueItem[] = [];
  private activeItem: QueueItem | null = null;
  private synth: SpeechSynthesis | null = typeof window !== 'undefined' ? window.speechSynthesis : null;

  constructor() {
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  }

  public enqueue(item: QueueItem): void {
    this.queue.push(item);
    this.process();
  }

  public clear(): void {
    this.queue = [];
    this.activeItem = null;
    if (this.synth) {
      this.synth.cancel();
    }
  }

  public getActiveItem(): QueueItem | null {
    return this.activeItem;
  }

  private process(): void {
    if (!this.synth || this.synth.speaking || this.activeItem) {
      return;
    }

    const next = this.queue.shift();
    if (!next) return;

    this.activeItem = next;

    if (next.onStart) {
      next.onStart();
    }

    // Handled by the SpeechSynthesis itself, but we can double safeguard
  }

  public markCompleted(): void {
    const completed = this.activeItem;
    this.activeItem = null;
    if (completed && completed.onEnd) {
      completed.onEnd();
    }
    this.process();
  }

  public markError(error: any): void {
    const failed = this.activeItem;
    this.activeItem = null;
    if (failed && failed.onError) {
      failed.onError(error);
    }
    this.process();
  }
}
