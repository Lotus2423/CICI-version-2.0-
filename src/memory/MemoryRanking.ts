export class MemoryRanking {
  /**
   * Automatically calculates importance score (0-100) for a given text.
   * Simple sentences like "Hi", "Hello", "How are you" get low score.
   * Informative statements like "My name is Lotus" or "I am building JARVIS" get high score.
   */
  public static calculateImportance(text: string): number {
    const cleaned = text.trim().toLowerCase();
    
    // Low importance keywords (trash greetings/questions)
    const lowImportancePatterns = [
      /^hi$/, /^hello$/, /^hey$/, /^hola$/, /^cici$/,
      /how are you/, /what's up/, /kya haal hai/,
      /ok/, /okay/, /yes/, /no/, /sure/, /fine/, /thanks/, /bye/
    ];

    for (const pattern of lowImportancePatterns) {
      if (pattern.test(cleaned)) {
        return 10; // Low score, will be ignored or deleted
      }
    }

    let score = 30; // base score

    // Profile identifiers
    if (cleaned.includes("my name is") || cleaned.includes("mera naam") || cleaned.includes("i am called") || cleaned.includes("naam h")) {
      score += 55;
    }
    // Preferences or keys
    if (cleaned.includes("favorite") || cleaned.includes("pata hai") || cleaned.includes("girlfriend") || cleaned.includes("like")) {
      score += 35;
    }
    // Projects or learning systems
    if (cleaned.includes("project") || cleaned.includes("jarvis") || cleaned.includes("build") || cleaned.includes("code") || cleaned.includes("system") || cleaned.includes("robot")) {
      score += 45;
    }
    // Hard facts / definitions / semantic learning
    if (cleaned.includes("is a") || cleaned.includes("means") || cleaned.includes("defined as") || cleaned.includes("seekho")) {
      score += 25;
    }

    // Length boost
    score += Math.min(20, Math.floor(cleaned.length / 5));

    return Math.min(100, score);
  }
}
