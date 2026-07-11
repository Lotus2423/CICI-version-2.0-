import { UserProfile, UserProfileData } from "./UserProfile";
import { WorkingMemory, WorkingMemoryData } from "./WorkingMemory";
import { LongTermMemory, LongTermFact } from "./LongTermMemory";
import { EpisodicMemory, EpisodicEvent } from "./EpisodicMemory";
import { SemanticMemory, SemanticConcept } from "./SemanticMemory";
import { MemoryRanking } from "./MemoryRanking";
import { MemorySearch, MemorySearchResult } from "./MemorySearch";

// Initial structure template to fallback on
import initialMemoryTemplate from "./memory.json";

export interface SkillEntry {
  trigger: string;
  action: string;
  importance: number;
}

export interface CompleteMemoryState {
  profile: UserProfileData;
  longTerm: LongTermFact[];
  episodic: EpisodicEvent[];
  working?: WorkingMemoryData;
  skills: SkillEntry[];
  concepts?: SemanticConcept[];
}

export class MemoryManager {
  private static instance: MemoryManager;
  
  public profile!: UserProfile;
  public workingMemory!: WorkingMemory;
  public longTermMemory!: LongTermMemory;
  public episodicMemory!: EpisodicMemory;
  public semanticMemory!: SemanticMemory;
  
  public skills: SkillEntry[] = [];
  public userEmotionHistory: string[] = ["happy"]; // Track recent user mood context

  private constructor() {
    this.loadState();
  }

  public static getInstance(): MemoryManager {
    if (!MemoryManager.instance) {
      MemoryManager.instance = new MemoryManager();
    }
    return MemoryManager.instance;
  }

  /**
   * Loads state from localStorage, falling back to the default memory.json template
   */
  private loadState() {
    try {
      const stored = localStorage.getItem("cici_memory_v2");
      let data: CompleteMemoryState;

      if (stored) {
        data = JSON.parse(stored);
      } else {
        data = initialMemoryTemplate as any as CompleteMemoryState;
      }

      this.profile = new UserProfile(data.profile);
      this.workingMemory = new WorkingMemory(data.working as any);
      this.longTermMemory = new LongTermMemory(data.longTerm || []);
      this.episodicMemory = new EpisodicMemory(data.episodic || []);
      this.semanticMemory = new SemanticMemory(data.concepts || []);
      this.skills = data.skills || [];
    } catch (e) {
      console.error("Failed to load memory state, resetting to default template", e);
      const data = initialMemoryTemplate as any as CompleteMemoryState;
      this.profile = new UserProfile(data.profile);
      this.workingMemory = new WorkingMemory();
      this.longTermMemory = new LongTermMemory(data.longTerm || []);
      this.episodicMemory = new EpisodicMemory(data.episodic || []);
      this.semanticMemory = new SemanticMemory(data.concepts || []);
      this.skills = data.skills || [];
    }
  }

  /**
   * Persists current memory parameters back to localStorage
   */
  public save() {
    try {
      const state: CompleteMemoryState = {
        profile: this.profile.getProfile(),
        longTerm: this.longTermMemory.getFacts(),
        episodic: this.episodicMemory.getEvents(),
        working: this.workingMemory.getSnapshot(),
        skills: this.skills,
        concepts: this.semanticMemory.getConcepts()
      };
      localStorage.setItem("cici_memory_v2", JSON.stringify(state));
    } catch (e) {
      console.error("Failed to save CICI memory", e);
    }
  }

  /**
   * Returns a complete JSON string of the current memory
   */
  public getMemoryJsonString(): string {
    const state = {
      profile: this.profile.getProfile(),
      longTerm: this.longTermMemory.getFacts(),
      episodic: this.episodicMemory.getEvents(),
      working: this.workingMemory.getSnapshot(),
      skills: this.skills,
      concepts: this.semanticMemory.getConcepts()
    };
    return JSON.stringify(state, null, 2);
  }

  /**
   * Wipes memory clean and resets to default template
   */
  public resetToDefault() {
    localStorage.removeItem("cici_memory_v2");
    this.loadState();
    this.save();
  }

  /**
   * Search all memories (Long-term, Episodic, Semantic) using our Vector/Similarity Search simulation.
   */
  public searchMemory(query: string): MemorySearchResult {
    return MemorySearch.search(
      query,
      this.longTermMemory.getFacts(),
      this.episodicMemory.getEvents(),
      this.semanticMemory.getConcepts()
    );
  }

  /**
   * Adds custom skills mapping specific spoken phrases to instant responses
   */
  public learnSkill(trigger: string, action: string) {
    const cleanTrigger = trigger.trim().toLowerCase();
    this.skills = this.skills.filter(s => s.trigger !== cleanTrigger);
    this.skills.push({
      trigger: cleanTrigger,
      action,
      importance: 90
    });
    this.addEpisodicEvent(`Learned new instant skill command: "${trigger}"`, 90);
    this.save();
  }

  /**
   * Evaluates if a factual record is worth saving (Importance Score Threshold Check)
   * Trash is deleted, high-value data is logged permanently!
   */
  public learnFact(key: string, value: string, textContext: string): boolean {
    const score = MemoryRanking.calculateImportance(textContext);
    
    if (score < 20) {
      console.log(`[Trash Filtered] Rejected key-value fact: "${key} -> ${value}" due to low importance score: ${score}`);
      return false; // Ignored/Trashed!
    }

    this.longTermMemory.setFact(key, value, score);
    this.addEpisodicEvent(`Discovered fact: ${key} is ${value}`, score);
    
    // Sync profile name or language if discovered
    if (key.toLowerCase() === "username" || key.toLowerCase() === "name") {
      this.profile.updateProfile({ name: value });
    }
    if (key.toLowerCase() === "language") {
      this.profile.updateProfile({ language: value });
    }

    this.save();
    return true;
  }

  /**
   * Evaluates and pushes a chronological timeline event
   */
  public addEpisodicEvent(description: string, importanceScore?: number) {
    const score = importanceScore !== undefined ? importanceScore : MemoryRanking.calculateImportance(description);
    if (score >= 15) {
      this.episodicMemory.addEvent(description, score);
      this.save();
    }
  }

  /**
   * Evaluates user emotions in message, updates state, and tracks the active user tone.
   */
  public evaluateUserEmotion(text: string) {
    const cleaned = text.toLowerCase();
    let currentEmotion = "happy";

    if (cleaned.includes("gussa") || cleaned.includes("angry") || cleaned.includes("rude") || cleaned.includes("stupid") || cleaned.includes("hate") || cleaned.includes("bakwas")) {
      currentEmotion = "angry";
    } else if (cleaned.includes("sad") || cleaned.includes("udaas") || cleaned.includes("bored") || cleaned.includes("alone") || cleaned.includes("cry")) {
      currentEmotion = "sad";
    } else if (cleaned.includes("wow") || cleaned.includes("amazing") || cleaned.includes("excited") || cleaned.includes("cool") || cleaned.includes("mast")) {
      currentEmotion = "excited";
    } else if (cleaned.includes("blush") || cleaned.includes("beautiful") || cleaned.includes("cute") || cleaned.includes("love you")) {
      currentEmotion = "shy";
    } else if (cleaned.includes("who are you") || cleaned.includes("confusion") || cleaned.includes("samajh nahi")) {
      currentEmotion = "confused";
    }

    this.userEmotionHistory.push(currentEmotion);
    if (this.userEmotionHistory.length > 5) {
      this.userEmotionHistory.shift();
    }

    // Update active mood in working memory
    this.workingMemory.setMood(currentEmotion);
  }

  /**
   * Checks if consecutive emotions indicate user frustration, adjusting the tone guidelines
   */
  public getActiveToneGuideline(): string {
    const recent = this.userEmotionHistory;
    const angryCount = recent.filter(e => e === "angry").length;
    const sadCount = recent.filter(e => e === "sad").length;

    if (angryCount >= 2) {
      return "Tone Directive: User is currently ANGRY or frustrated. CICI must adopt an extremely apologetic, calming, supportive, and comforting mixed-Hindi/English voice tone to appease the user.";
    }
    if (sadCount >= 2) {
      return "Tone Directive: User is feeling SAD or low. CICI should be incredibly warm, cheering, empathetic, and sweet to make them happy.";
    }
    
    return "Tone Directive: Normal, expressive, highly mood-aware, empathetic Hinglish companion.";
  }

  /**
   * Main conversational parsing engine: Inspects prompt and response to discover and record memories!
   */
  public processSpeechMemory(userInput: string, aiResponse: string) {
    const uClean = userInput.trim();
    if (!uClean) return;

    // 1. Evaluate emotions
    this.evaluateUserEmotion(uClean);

    // 2. Track current working task
    if (uClean.toLowerCase().includes("kaam") || uClean.toLowerCase().includes("task") || uClean.toLowerCase().includes("building") || uClean.toLowerCase().includes("project")) {
      this.workingMemory.setTask(userInput);
    }
    this.workingMemory.setLastCommand(userInput);
    this.workingMemory.addMessage("user", userInput);
    this.workingMemory.addMessage("assistant", aiResponse);

    // 3. Search for name declarations
    // "my name is Lotus" / "mera naam Lotus hai"
    const nameMatch = userInput.match(/(?:my name is|mera naam|naam mera|naam hai)\s+([A-Za-z0-9\s\u0900-\u097F]+)(?:\s+hai)?/i);
    if (nameMatch && nameMatch[1]) {
      const extractedName = nameMatch[1].replace(/hai/i, "").trim();
      if (extractedName.length > 1) {
        this.learnFact("userName", extractedName, userInput);
      }
    }

    // 4. Favorite parameters extraction
    // "my favorite color is blue"
    const favMatch = userInput.match(/(?:favorite|favourite|pasandida)\s+([a-zA-Z\u0900-\u097F]+)\s+(?:is|hai)\s+([A-Za-z0-9\s\u0900-\u097F]+)/i);
    if (favMatch && favMatch[1] && favMatch[2]) {
      const key = `favorite_${favMatch[1].trim().toLowerCase()}`;
      this.learnFact(key, favMatch[2].trim(), userInput);
    }

    // 5. Build/Project declaration
    if (userInput.toLowerCase().includes("project") || userInput.toLowerCase().includes("building")) {
      const projectMatch = userInput.match(/(?:building|working on|project name is|project is)\s+([A-Za-z0-9\s\-_]+)/i);
      if (projectMatch && projectMatch[1]) {
        this.learnFact("project", projectMatch[1].trim(), userInput);
      }
    }

    // 6. Relationship status
    if (userInput.toLowerCase().includes("girlfriend") || userInput.toLowerCase().includes("gf")) {
      if (userInput.toLowerCase().includes("yes") || userInput.toLowerCase().includes("haan") || userInput.toLowerCase().includes("hai")) {
        this.learnFact("girlfriend", "Yes", userInput);
      } else if (userInput.toLowerCase().includes("no") || userInput.toLowerCase().includes("nahi")) {
        this.learnFact("girlfriend", "No", userInput);
      }
    }

    // 7. General declaration matcher: "I live in Delhi" / "I have a robot"
    if (userInput.toLowerCase().startsWith("i have a ") || userInput.toLowerCase().startsWith("i have ")) {
      const item = userInput.substring(7).trim();
      if (item) {
        this.learnFact(item.split(" ")[0] || "possession", item, userInput);
      }
    }

    // 8. Log speech event chronologically to Episodic timeline
    this.addEpisodicEvent(`User said: "${userInput}"`, MemoryRanking.calculateImportance(userInput));

    this.save();
  }

  /**
   * Generates a fully compiled, structured context summary containing long-term facts,
   * recent logs, semantic lookups, and short-term parameters to pass as Gemini System Instructions.
   * This gives Gemini instantaneous access to all user parameters!
   */
  public getMemoryPromptContext(query: string): string {
    const matches = this.searchMemory(query);
    const profile = this.profile.getProfile();
    const toneGuideline = this.getActiveToneGuideline();

    let context = `\n\n=== CICI BRAIN MEMORY ENGINE ===\n`;
    context += `[USER PROFILE]\n`;
    context += `- Name: ${profile.name}\n`;
    context += `- Language: ${profile.language}\n`;
    if (Object.keys(profile.preferences).length > 0) {
      context += `- Preferences: ${JSON.stringify(profile.preferences)}\n`;
    }

    context += `\n[LONG-TERM MEMORY FACTS]\n`;
    const facts = this.longTermMemory.getFacts();
    if (facts.length > 0) {
      facts.forEach(f => {
        context += `- ${f.key}: ${f.value} (Importance: ${f.importance})\n`;
      });
    } else {
      context += `- No permanent facts stored yet.\n`;
    }

    context += `\n[EPISODIC TIMELINE EVENTS]\n`;
    const events = this.episodicMemory.getEvents().slice(0, 5);
    if (events.length > 0) {
      events.forEach(e => {
        const timeStr = new Date(e.timestamp).toLocaleTimeString();
        context += `- [${timeStr}] ${e.description} (Importance: ${e.importance})\n`;
      });
    }

    context += `\n[WORKING SHORT-TERM MEMORY (RAM)]\n`;
    context += `- Current Active Task: ${this.workingMemory.currentTask || "Idle / Social conversation"}\n`;
    context += `- Last Received Command: ${this.workingMemory.lastCommand || "None"}\n`;
    context += `- Current CICI Emotion State: ${this.workingMemory.mood}\n`;

    context += `\n[SEMANTIC CONCEPTS LINKED]\n`;
    const concepts = this.semanticMemory.getConcepts();
    concepts.forEach(c => {
      context += `- ${c.concept}: ${c.definition} [Links: ${c.relations.join(", ")}]\n`;
    });

    if (this.skills.length > 0) {
      context += `\n[INSTANT TRIGGER SKILLS LEARNED]\n`;
      this.skills.forEach(s => {
        context += `- Command: "${s.trigger}" -> Response: "${s.action}"\n`;
      });
    }

    if (matches.bestMatch) {
      context += `\n[BEST VECTOR SEARCH MATCH (Score: ${matches.bestMatch.score.toFixed(2)})]\n`;
      context += `- Relevant Query Match: "${matches.bestMatch.key}" -> "${matches.bestMatch.value}"\n`;
    }

    context += `\n[EMOTION ENGINE STATUS]\n`;
    context += `- User's recent emotions: ${this.userEmotionHistory.join(" -> ")}\n`;
    context += `- ${toneGuideline}\n`;
    context += `=================================\n\n`;

    return context;
  }
}
