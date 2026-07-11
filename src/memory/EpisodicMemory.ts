export interface EpisodicEvent {
  id: string;
  description: string;
  timestamp: number;
  importance: number;
}

export class EpisodicMemory {
  private events: EpisodicEvent[] = [];

  constructor(initialEvents?: EpisodicEvent[]) {
    if (initialEvents) {
      this.events = initialEvents;
    }
  }

  getEvents(): EpisodicEvent[] {
    return this.events.sort((a, b) => b.timestamp - a.timestamp);
  }

  addEvent(description: string, importance: number = 50) {
    this.events.push({
      id: Math.random().toString(36).substring(2, 9),
      description,
      timestamp: Date.now(),
      importance
    });
    // Keep episodic history from expanding infinitely (max 50 to maintain clean contexts)
    if (this.events.length > 50) {
      this.events.shift();
    }
  }

  clear() {
    this.events = [];
  }
}
