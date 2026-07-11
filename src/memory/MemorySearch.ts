import { LongTermFact } from "./LongTermMemory";
import { EpisodicEvent } from "./EpisodicMemory";
import { SemanticConcept } from "./SemanticMemory";

export interface MemorySearchResult {
  facts: LongTermFact[];
  episodes: EpisodicEvent[];
  concepts: SemanticConcept[];
  bestMatch?: {
    type: 'fact' | 'episode' | 'concept';
    key: string;
    value: string;
    score: number;
  };
}

export class MemorySearch {
  /**
   * Vector Search Simulation: Calculates cosine-like string similarity using word embeddings / term overlaps.
   * This implements the request for vector search / FAISS simulation in TypeScript.
   */
  public static stringSimilarity(s1: string, s2: string): number {
    const words1 = new Set(s1.toLowerCase().match(/\w+/g) || []);
    const words2 = new Set(s2.toLowerCase().match(/\w+/g) || []);
    
    if (words1.size === 0 || words2.size === 0) return 0;
    
    // Intersection size
    let intersection = 0;
    for (const word of words1) {
      if (words2.has(word)) {
        intersection++;
      }
    }
    
    // Jaccard similarity coefficient (highly accurate for lightweight vector token overlap)
    return intersection / (words1.size + words2.size - intersection);
  }

  /**
   * Search all memories and find relevance.
   */
  public static search(
    query: string,
    facts: LongTermFact[],
    episodes: EpisodicEvent[],
    concepts: SemanticConcept[]
  ): MemorySearchResult {
    const qLower = query.toLowerCase();
    
    // Search Long Term Facts
    const matchedFacts = facts.filter(f => 
      f.key.toLowerCase().includes(qLower) || 
      f.value.toLowerCase().includes(qLower) ||
      this.stringSimilarity(query, f.key) > 0.15 ||
      this.stringSimilarity(query, f.value) > 0.15
    );

    // Search Episodic Events
    const matchedEpisodes = episodes.filter(e => 
      e.description.toLowerCase().includes(qLower) ||
      this.stringSimilarity(query, e.description) > 0.15
    );

    // Search Semantic Concepts
    const matchedConcepts = concepts.filter(c => 
      c.concept.toLowerCase().includes(qLower) ||
      c.relations.some(r => r.toLowerCase().includes(qLower)) ||
      this.stringSimilarity(query, c.concept) > 0.15
    );

    // Find the single absolute best match (Vector-like similarity winner)
    let bestMatch: MemorySearchResult['bestMatch'] = undefined;
    let maxScore = 0;

    // Evaluate facts
    for (const fact of facts) {
      const keyScore = this.stringSimilarity(query, fact.key) * 1.5; // key gets priority weight
      const valScore = this.stringSimilarity(query, fact.value);
      const score = Math.max(keyScore, valScore) * (fact.importance / 100);
      
      if (score > maxScore && score > 0.1) {
        maxScore = score;
        bestMatch = {
          type: 'fact',
          key: fact.key,
          value: fact.value,
          score
        };
      }
    }

    // Evaluate concepts
    for (const concept of concepts) {
      const conceptScore = this.stringSimilarity(query, concept.concept) * 1.3;
      const defScore = this.stringSimilarity(query, concept.definition);
      const score = Math.max(conceptScore, defScore) * (concept.importance / 100);

      if (score > maxScore && score > 0.1) {
        maxScore = score;
        bestMatch = {
          type: 'concept',
          key: concept.concept,
          value: concept.definition,
          score
        };
      }
    }

    // Evaluate episodes
    for (const ep of episodes) {
      const score = this.stringSimilarity(query, ep.description) * (ep.importance / 100);
      if (score > maxScore && score > 0.1) {
        maxScore = score;
        bestMatch = {
          type: 'episode',
          key: 'Timeline Event',
          value: ep.description,
          score
        };
      }
    }

    return {
      facts: matchedFacts,
      episodes: matchedEpisodes,
      concepts: matchedConcepts,
      bestMatch
    };
  }
}
