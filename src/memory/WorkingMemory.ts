export interface WorkingMemoryData {
  currentTask: string;
  conversation: { role: string; content: string; timestamp: number }[];
  lastCommand: string;
  mood: string;
}

export class WorkingMemory {
  public currentTask: string = "";
  public conversation: { role: string; content: string; timestamp: number }[] = [];
  public lastCommand: string = "";
  public mood: string = "idle";

  constructor(initial?: Partial<WorkingMemoryData>) {
    if (initial) {
      this.currentTask = initial.currentTask || "";
      this.conversation = initial.conversation || [];
      this.lastCommand = initial.lastCommand || "";
      this.mood = initial.mood || "idle";
    }
  }

  setTask(task: string) {
    this.currentTask = task;
  }

  setLastCommand(command: string) {
    this.lastCommand = command;
  }

  setMood(mood: string) {
    this.mood = mood;
  }

  addMessage(role: string, content: string) {
    this.conversation.push({ role, content, timestamp: Date.now() });
    // Keep short-term working memory conversation length small
    if (this.conversation.length > 5) {
      this.conversation.shift();
    }
  }

  getSnapshot(): WorkingMemoryData {
    return {
      currentTask: this.currentTask,
      conversation: this.conversation,
      lastCommand: this.lastCommand,
      mood: this.mood
    };
  }
}
