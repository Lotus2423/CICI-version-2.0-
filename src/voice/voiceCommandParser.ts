/**
 * Voice Command Parser Utility
 * Extracts local triggers and parameters from voice-to-text inputs
 */

export type VoiceCommandType = 
  | 'SET_TAB' 
  | 'PLAY_MUSIC' 
  | 'STOP_MUSIC' 
  | 'SLEEP' 
  | 'WAKE_UP'
  | 'VOLUME' 
  | 'NONE';

export interface VoiceCommandAction {
  type: VoiceCommandType;
  payload?: any;
  feedbackSpeech: string;
}

/**
 * Parses incoming voice text to determine if it matches local offline commands.
 * If matched, returns the corresponding action and a feedback string.
 */
export function parseVoiceCommand(voiceText: string, currentSleepState: boolean): VoiceCommandAction {
  const textLower = voiceText.toLowerCase().trim();

  // 1. If currently in sleep standby state
  if (currentSleepState) {
    if (
      textLower.includes('wake up') || 
      textLower.includes('hello cici') || 
      textLower.includes('hey cici') || 
      textLower.includes('cici')
    ) {
      return {
        type: 'WAKE_UP',
        feedbackSpeech: "I am awake. Ready for your commands."
      };
    }
    return { type: 'NONE', feedbackSpeech: '' };
  }

  // 2. Direct tab switching triggers
  if (textLower.includes('open browser')) {
    return {
      type: 'SET_TAB',
      payload: 'browser',
      feedbackSpeech: "Opening Web Browser panel."
    };
  }
  if (textLower.includes('close browser') || textLower.includes('go home') || textLower.includes('open home')) {
    return {
      type: 'SET_TAB',
      payload: 'home',
      feedbackSpeech: "Returning to system core."
    };
  }
  if (textLower.includes('open files') || textLower.includes('open code')) {
    return {
      type: 'SET_TAB',
      payload: 'files',
      feedbackSpeech: "Opening file system panel."
    };
  }
  if (textLower.includes('open calendar') || textLower.includes('open schedule')) {
    return {
      type: 'SET_TAB',
      payload: 'calendar',
      feedbackSpeech: "Opening calendar panel."
    };
  }
  if (textLower.includes('open automation')) {
    return {
      type: 'SET_TAB',
      payload: 'automation',
      feedbackSpeech: "Opening automated workflow panel."
    };
  }
  if (textLower.includes('open memory') || textLower.includes('open knowledge')) {
    return {
      type: 'SET_TAB',
      payload: 'memory',
      feedbackSpeech: "Opening knowledge graph."
    };
  }
  if (textLower.includes('open settings') || textLower.includes('open configuration')) {
    return {
      type: 'SET_TAB',
      payload: 'settings',
      feedbackSpeech: "Opening system settings."
    };
  }

  // 3. Audio / Music triggers
  if (textLower.includes('play music')) {
    return {
      type: 'PLAY_MUSIC',
      feedbackSpeech: "Initiating neural audio engine. Playing Synthetic Horizons."
    };
  }
  if (textLower.includes('stop music')) {
    return {
      type: 'STOP_MUSIC',
      feedbackSpeech: "Pausing audio playback."
    };
  }

  // 4. Sleep standby triggers
  if (textLower.includes('sleep') || textLower.includes('stop listening') || textLower.includes('go to sleep')) {
    return {
      type: 'SLEEP',
      feedbackSpeech: "Entering sleep standby. Speak wake up to reactivate."
    };
  }

  // 5. Volume adjustment triggers
  if (textLower.includes('volume')) {
    const match = textLower.match(/volume (\d+)/);
    if (match) {
      const val = parseInt(match[1], 10) / 100;
      const cleanVal = Math.min(1.0, Math.max(0.0, val));
      return {
        type: 'VOLUME',
        payload: cleanVal,
        feedbackSpeech: `Volume adjusted to ${match[1]} percent.`
      };
    }
    if (textLower.includes('volume fifty percent') || textLower.includes('volume 50')) {
      return {
        type: 'VOLUME',
        payload: 0.5,
        feedbackSpeech: "Volume set to fifty percent."
      };
    }
    if (textLower.includes('volume maximum') || textLower.includes('volume 100')) {
      return {
        type: 'VOLUME',
        payload: 1.0,
        feedbackSpeech: "Volume set to maximum."
      };
    }
  }

  // No offline local commands matched
  return { type: 'NONE', feedbackSpeech: '' };
}
