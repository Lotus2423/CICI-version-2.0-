import { SelfLearningSkill } from "../types";

export class SkillMatcher {
  /**
   * Normalizes words, stripping punctuations and converting Hinglish/English synonyms
   */
  private static normalizeText(text: string): string {
    let lower = text.toLowerCase().trim();
    // Strip common punctuation marks
    lower = lower.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, "");
    
    // Hinglish Synonym Mapping
    const synonyms: Record<string, string> = {
      "kholo": "open",
      "chalao": "run",
      "shuru": "start",
      "banao": "create",
      "likho": "type",
      "intezar": "wait",
      "ready": "start",
      "chalu": "start",
      "shuru karo": "start"
    };

    let words = lower.split(/\s+/);
    words = words.map(word => synonyms[word] || word);
    return words.join(" ");
  }

  /**
   * Calculates Jaccard similarity score between two strings
   */
  public static calculateJaccardSimilarity(str1: string, str2: string): number {
    const s1 = new Set(this.normalizeText(str1).split(/\s+/).filter(w => w.length > 1));
    const s2 = new Set(this.normalizeText(str2).split(/\s+/).filter(w => w.length > 1));
    
    if (s1.size === 0 && s2.size === 0) return 1;
    if (s1.size === 0 || s2.size === 0) return 0;
    
    const intersection = new Set([...s1].filter(x => s2.has(x)));
    const union = new Set([...s1, ...s2]);
    
    return intersection.size / union.size;
  }

  /**
   * Tries to find the best matching skill for a user spoken or typed command
   */
  public static findBestMatch(
    userInput: string, 
    skills: SelfLearningSkill[], 
    threshold = 0.38
  ): { skill: SelfLearningSkill; confidence: number } | null {
    if (!userInput || skills.length === 0) return null;

    const normalizedInput = this.normalizeText(userInput);
    let bestSkill: SelfLearningSkill | null = null;
    let highestScore = 0;

    for (const skill of skills) {
      for (const trigger of skill.trigger) {
        const normalizedTrigger = this.normalizeText(trigger);
        
        // 1. Check exact or direct containment (highest priority)
        if (normalizedInput === normalizedTrigger) {
          return { skill, confidence: 1.0 };
        }
        
        if (normalizedInput.includes(normalizedTrigger) || normalizedTrigger.includes(normalizedInput)) {
          const containmentScore = Math.min(normalizedTrigger.length, normalizedInput.length) / Math.max(normalizedTrigger.length, normalizedInput.length);
          const score = 0.8 + (containmentScore * 0.15);
          if (score > highestScore) {
            highestScore = score;
            bestSkill = skill;
          }
        }

        // 2. Compute Jaccard/Semantic word similarity
        const similarity = this.calculateJaccardSimilarity(userInput, trigger);
        if (similarity > highestScore) {
          highestScore = similarity;
          bestSkill = skill;
        }
      }
    }

    if (bestSkill && highestScore >= threshold) {
      return { skill: bestSkill, confidence: Math.min(highestScore, 0.98) };
    }

    return null;
  }
}
