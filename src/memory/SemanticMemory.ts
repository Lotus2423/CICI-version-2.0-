export interface SemanticConcept {
  concept: string;
  relations: string[];
  definition: string;
  importance: number;
}

export class SemanticMemory {
  private database: SemanticConcept[] = [
    { concept: "Servo Motor", relations: ["Arduino", "Hardware", "Robotics"], definition: "A rotary actuator that allows for precise control of angular position.", importance: 70 },
    { concept: "Arduino", relations: ["Servo Motor", "Microcontroller", "C++"], definition: "An open-source electronics platform based on easy-to-use hardware and software.", importance: 80 },
    { concept: "Python", relations: ["OpenCV", "AI", "Scripting"], definition: "A high-level general-purpose programming language ideal for AI and hardware interfacing.", importance: 85 },
    { concept: "React", relations: ["Gemini", "UI", "TypeScript"], definition: "A frontend JavaScript library for building component-based user interfaces.", importance: 90 },
    { concept: "Gemini", relations: ["React", "AI", "LLM"], definition: "Google's ultra-advanced large language model powering virtual intelligence and reasoning.", importance: 95 },
    { concept: "OpenCV", relations: ["Python", "Computer Vision", "Camera"], definition: "A library of programming functions mainly aimed at real-time computer vision.", importance: 80 }
  ];

  constructor(initialConcepts?: SemanticConcept[]) {
    if (initialConcepts && initialConcepts.length > 0) {
      this.database = initialConcepts;
    }
  }

  getConcepts(): SemanticConcept[] {
    return this.database;
  }

  addConcept(concept: string, relations: string[], definition: string, importance: number = 60) {
    this.database = this.database.filter(c => c.concept.toLowerCase() !== concept.toLowerCase());
    this.database.push({
      concept,
      relations,
      definition,
      importance
    });
  }

  getConcept(name: string): SemanticConcept | undefined {
    return this.database.find(c => c.concept.toLowerCase() === name.toLowerCase());
  }
}
