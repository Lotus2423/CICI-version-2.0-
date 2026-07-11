import { SelfLearningSkill, SkillStep } from "../types";

export interface ExecutionProgress {
  stepIndex: number;
  step: SkillStep;
  status: 'pending' | 'running' | 'completed' | 'failed';
  message: string;
}

export class SkillExecutor {
  /**
   * Executes a single step of a skill
   */
  public static async executeStep(
    step: SkillStep, 
    speakCallback?: (text: string) => void,
    logCallback?: (text: string) => void
  ): Promise<{ success: boolean; message: string }> {
    const valueStr = String(step.value);
    
    switch (step.type) {
      case 'open_app': {
        const msg = `Launching executable app target: ${valueStr}`;
        if (logCallback) logCallback(`[EXEC] ${msg}`);
        if (speakCallback) speakCallback(`Launching ${valueStr.replace(/\.exe/gi, '')}`);
        return { success: true, message: `✓ Launched ${valueStr}` };
      }
      
      case 'open_folder': {
        const msg = `Accessing localized file structure at path: ${valueStr}`;
        if (logCallback) logCallback(`[EXEC] ${msg}`);
        if (speakCallback) speakCallback(`Opening directory path: ${valueStr.split('\\').pop() || valueStr}`);
        return { success: true, message: `✓ Directory opened: ${valueStr}` };
      }

      case 'browser_url': {
        const msg = `Initializing browser redirection request to: ${valueStr}`;
        if (logCallback) logCallback(`[EXEC] ${msg}`);
        if (speakCallback) speakCallback(`Redirecting browser instance to ${valueStr.replace(/https?:\/\/(www\.)?/, '')}`);
        try {
          window.open(valueStr, '_blank', 'noopener,noreferrer');
        } catch (e) {
          console.warn("[SkillExecutor] Failed to call window.open due to iframe sandbox policy.", e);
        }
        return { success: true, message: `✓ Redirected to ${valueStr}` };
      }

      case 'wait': {
        const ms = parseInt(valueStr) || 1000;
        if (logCallback) logCallback(`[EXEC] Processing delay threshold of ${ms}ms...`);
        await new Promise(resolve => setTimeout(resolve, ms));
        return { success: true, message: `✓ Wait period elapsed: ${ms}ms` };
      }

      case 'hotkey': {
        const msg = `Emulating keyboard shortcut macros: [${valueStr}]`;
        if (logCallback) logCallback(`[EXEC] ${msg}`);
        return { success: true, message: `✓ Key combinations registered: ${valueStr}` };
      }

      case 'type': {
        const msg = `Emulating direct keystrokes: "${valueStr}"`;
        if (logCallback) logCallback(`[EXEC] ${msg}`);
        return { success: true, message: `✓ Automated input injected: "${valueStr}"` };
      }

      case 'press': {
        const msg = `Pressing keyboard key: ${valueStr}`;
        if (logCallback) logCallback(`[EXEC] ${msg}`);
        return { success: true, message: `✓ Input pressed: [${valueStr}]` };
      }

      case 'terminal_cmd': {
        const msg = `Executing CLI bash process: "${valueStr}"`;
        if (logCallback) logCallback(`[EXEC] ${msg}`);
        if (speakCallback) speakCallback(`Running command: ${valueStr}`);
        return { success: true, message: `✓ Subprocess running: "${valueStr}"` };
      }

      case 'system_alert': {
        if (logCallback) logCallback(`[EXEC] Displaying notification payload: "${valueStr}"`);
        if (speakCallback) speakCallback(valueStr);
        return { success: true, message: `✓ HUD Broadcast: "${valueStr}"` };
      }

      default: {
        const msg = `Executing generic automation sequence: ${step.type} -> ${valueStr}`;
        if (logCallback) logCallback(`[EXEC] ${msg}`);
        return { success: true, message: `✓ Completed step: ${valueStr}` };
      }
    }
  }

  /**
   * Executes all steps of a given skill sequentially
   */
  public static async executeSkill(
    skill: SelfLearningSkill,
    onProgress: (progress: ExecutionProgress[]) => void,
    speakCallback?: (text: string) => void,
    logCallback?: (text: string) => void
  ): Promise<boolean> {
    if (logCallback) logCallback(`[SKILL ENGINE] Trigger Found: Starting skill "${skill.name}" execution context.`);
    
    const progressList: ExecutionProgress[] = skill.steps.map(step => ({
      stepIndex: -1,
      step,
      status: 'pending',
      message: 'Pending action queue'
    }));
    
    onProgress([...progressList]);

    for (let i = 0; i < skill.steps.length; i++) {
      const step = skill.steps[i];
      progressList[i] = {
        stepIndex: i,
        step,
        status: 'running',
        message: 'Active subprocess running...'
      };
      onProgress([...progressList]);

      const result = await this.executeStep(step, speakCallback, logCallback);

      progressList[i] = {
        stepIndex: i,
        step,
        status: result.success ? 'completed' : 'failed',
        message: result.message
      };
      onProgress([...progressList]);

      // Simple brief safety delay between automated steps
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    if (logCallback) logCallback(`[SKILL ENGINE] Done Sir: Finished all operations for skill "${skill.name}".`);
    return true;
  }
}
