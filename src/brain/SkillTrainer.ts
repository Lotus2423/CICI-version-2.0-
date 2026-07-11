import { SelfLearningSkill, SkillStep } from "../types";

export class SkillTrainer {
  private static instance: SkillTrainer;

  private isRecordingActive = false;
  private currentName = "";
  private currentTriggers: string[] = [];
  private steps: SkillStep[] = [];

  private constructor() {}

  public static getInstance(): SkillTrainer {
    if (!SkillTrainer.instance) {
      SkillTrainer.instance = new SkillTrainer();
    }
    return SkillTrainer.instance;
  }

  public startTraining(name: string, triggers: string[]) {
    this.isRecordingActive = true;
    this.currentName = name;
    this.currentTriggers = triggers.map(t => t.toLowerCase().trim()).filter(t => t.length > 0);
    this.steps = [];
  }

  public recordStep(type: SkillStep['type'], value: string) {
    if (!this.isRecordingActive) return;
    
    // Prevent duplicate consecutive identical steps
    const lastStep = this.steps[this.steps.length - 1];
    if (lastStep && lastStep.type === type && lastStep.value === value) {
      return;
    }

    this.steps.push({ type, value });
  }

  public removeStep(index: number) {
    if (index >= 0 && index < this.steps.length) {
      this.steps.splice(index, 1);
    }
  }

  public getSteps(): SkillStep[] {
    return [...this.steps];
  }

  public setSteps(newSteps: SkillStep[]) {
    this.steps = [...newSteps];
  }

  public getTrainingInfo() {
    return {
      isRecordingActive: this.isRecordingActive,
      name: this.currentName,
      triggers: this.currentTriggers,
      stepsCount: this.steps.length
    };
  }

  public compileSkill(): SelfLearningSkill {
    if (!this.isRecordingActive) {
      throw new Error("No active training session in progress.");
    }

    const uniqueId = "skill_" + Date.now();
    const finalSkill: SelfLearningSkill = {
      id: uniqueId,
      name: this.currentName || "Custom Learnt Automation",
      trigger: this.currentTriggers.length > 0 ? this.currentTriggers : [this.currentName.toLowerCase()],
      steps: [...this.steps],
      created: Date.now()
    };

    this.reset();
    return finalSkill;
  }

  public reset() {
    this.isRecordingActive = false;
    this.currentName = "";
    this.currentTriggers = [];
    this.steps = [];
  }
}
