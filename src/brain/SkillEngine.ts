import { SelfLearningSkill, SkillStep } from "../types";
import { SkillMatcher } from "./SkillMatcher";
import defaultSkillsData from "./skills.json";

export class SkillEngine {
  private static instance: SkillEngine;
  private skills: SelfLearningSkill[] = [];

  private constructor() {
    this.loadSkills();
  }

  public static getInstance(): SkillEngine {
    if (!SkillEngine.instance) {
      SkillEngine.instance = new SkillEngine();
    }
    return SkillEngine.instance;
  }

  /**
   * Loads default skills from JSON file and appends custom learned skills from localStorage
   */
  public loadSkills(): SelfLearningSkill[] {
    try {
      const defaultSkills: SelfLearningSkill[] = (defaultSkillsData.skills || []) as any[];
      const storedCustom = localStorage.getItem("cici_self_learned_skills_v1");
      
      let customSkills: SelfLearningSkill[] = [];
      if (storedCustom) {
        customSkills = JSON.parse(storedCustom);
      }

      // Merge and prevent duplicates by ID
      const skillMap = new Map<string, SelfLearningSkill>();
      defaultSkills.forEach(s => skillMap.set(s.id, s));
      customSkills.forEach(s => skillMap.set(s.id, s));

      this.skills = Array.from(skillMap.values());
    } catch (e) {
      console.error("[SkillEngine] Failed to load self-learned skills, falling back to static schema", e);
      this.skills = (defaultSkillsData.skills || []) as any[];
    }
    return this.skills;
  }

  public getSkills(): SelfLearningSkill[] {
    return this.skills;
  }

  /**
   * Adds and saves a newly learned skill
   */
  public addSkill(skill: SelfLearningSkill): void {
    // Save to active list
    this.skills.push(skill);

    // Save only custom ones to local storage
    try {
      const storedCustom = localStorage.getItem("cici_self_learned_skills_v1");
      let customSkills: SelfLearningSkill[] = [];
      if (storedCustom) {
        customSkills = JSON.parse(storedCustom);
      }
      
      customSkills.push(skill);
      localStorage.setItem("cici_self_learned_skills_v1", JSON.stringify(customSkills));
    } catch (e) {
      console.error("[SkillEngine] Failed to serialize custom skill to localStorage", e);
    }
  }

  /**
   * Deletes a learned or default skill
   */
  public deleteSkill(id: string): void {
    this.skills = this.skills.filter(s => s.id !== id);
    
    try {
      const storedCustom = localStorage.getItem("cici_self_learned_skills_v1");
      if (storedCustom) {
        let customSkills: SelfLearningSkill[] = JSON.parse(storedCustom);
        customSkills = customSkills.filter(s => s.id !== id);
        localStorage.setItem("cici_self_learned_skills_v1", JSON.stringify(customSkills));
      }
    } catch (e) {
      console.error("[SkillEngine] Failed to delete custom skill from storage", e);
    }
  }

  /**
   * Resets skills to defaults from skills.json
   */
  public resetToDefault(): void {
    localStorage.removeItem("cici_self_learned_skills_v1");
    this.skills = (defaultSkillsData.skills || []) as any[];
  }

  /**
   * Match user text query to skill triggers
   */
  public matchSkill(query: string): { skill: SelfLearningSkill; confidence: number } | null {
    return SkillMatcher.findBestMatch(query, this.skills);
  }
}
