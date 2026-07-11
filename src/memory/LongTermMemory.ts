export interface LongTermFact {
  key: string;
  value: string;
  importance: number;
  timestamp: number;
}

export class LongTermMemory {
  private facts: LongTermFact[] = [];

  constructor(initialFacts?: LongTermFact[]) {
    if (initialFacts) {
      this.facts = initialFacts;
    }
  }

  getFacts(): LongTermFact[] {
    return this.facts;
  }

  getFact(key: string): string | undefined {
    const fact = this.facts.find(f => f.key.toLowerCase() === key.toLowerCase());
    return fact ? fact.value : undefined;
  }

  setFact(key: string, value: string, importance: number = 80) {
    // Overwrite existing fact with the same key
    this.facts = this.facts.filter(f => f.key.toLowerCase() !== key.toLowerCase());
    this.facts.push({
      key,
      value,
      importance,
      timestamp: Date.now()
    });
  }

  deleteFact(key: string) {
    this.facts = this.facts.filter(f => f.key.toLowerCase() !== key.toLowerCase());
  }
}
