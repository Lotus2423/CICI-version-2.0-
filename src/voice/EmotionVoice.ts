/**
 * Emotion Voice Engine
 * Handles deterministic emotion classification, intensity calculation, and voice feeling properties
 */

export type CiciEmotion = 
  | 'idle' 
  | 'happy' 
  | 'thinking' 
  | 'speaking' 
  | 'excited' 
  | 'sleep' 
  | 'error' 
  | 'sad' 
  | 'wink' 
  | 'shy' 
  | 'angry';

export interface VoiceVibeMetrics {
  rate: number;
  pitch: number;
  emotionLabel: string;
}

/**
 * Maps the text response directly to a stable, non-random CICI emotion.
 */
export function determineEmotionFromText(text: string): CiciEmotion {
  const norm = text.toLowerCase();

  // Consistent matches (no random)
  if (norm.includes("love") || norm.includes("❤️") || norm.includes("pyaar") || norm.includes("blush") || norm.includes("shy")) {
    return 'shy';
  }
  if (norm.includes("great") || norm.includes("awesome") || norm.includes("excited") || norm.includes("wow") || norm.includes("cool")) {
    return 'excited';
  }
  if (norm.includes("thanks") || norm.includes("thank you") || norm.includes("shukriya") || norm.includes("happy") || norm.includes("khush")) {
    return 'happy';
  }

  // Emoji-to-Emotion mappings
  if (/[😀😄😊❤️]/.test(text)) {
    return 'happy';
  }
  if (/[😢😭🥺]/.test(text)) {
    return 'sad';
  }
  if (/[😠😡]/.test(text)) {
    return 'angry';
  }
  if (/[🤔]/.test(text)) {
    return 'thinking';
  }
  if (/[😴]/.test(text)) {
    return 'sleep';
  }

  // Angry/offended keywords
  if (
    norm.includes('angry') || norm.includes('gussa') || norm.includes('mad') || norm.includes('hate') || 
    norm.includes('stupid') || norm.includes('idiot') || norm.includes('shut up') || norm.includes('chup') ||
    norm.includes('useless') || norm.includes('pagal') || norm.includes('galat') || norm.includes('nonsense')
  ) {
    return 'angry';
  }

  // Sad/sorrowful keywords
  if (
    norm.includes('sad') || norm.includes('udhas') || norm.includes('udas') || norm.includes('cry') || 
    norm.includes('sorry') || norm.includes('lonely') || norm.includes('ignore') || norm.includes('akela')
  ) {
    return 'sad';
  }

  // Playful/wink keywords
  if (
    norm.includes('joke') || norm.includes('wink') || norm.includes('funny') || norm.includes('haha') || 
    norm.includes('lol') || norm.includes('masti') || norm.includes('fun')
  ) {
    return 'wink';
  }

  // Sleep keywords
  if (
    norm.includes('sleep') || norm.includes('night') || norm.includes('tired') || norm.includes('so ja') || 
    norm.includes('goodnight')
  ) {
    return 'sleep';
  }

  if (norm.includes('analyzing') || norm.includes('thinking') || norm.includes('calculating') || norm.includes('scanning')) {
    return 'thinking';
  }

  return 'speaking';
}

/**
 * Calculates emotional intensity (e.g. 100% for multiple emojis like 😊😊😊, 30% for single mild cues)
 */
export function calculateEmotionIntensity(text: string): number {
  let intensity = 40; // Default base

  const emojiCount = (text.match(/[\u{1F300}-\u{1FAFF}\u{1F600}-\u{1F64F}\u{2600}-\u{27BF}]/gu) || []).length;
  if (emojiCount >= 3) {
    intensity = 100;
  } else if (emojiCount === 2) {
    intensity = 80;
  } else if (emojiCount === 1) {
    intensity = 60;
  } else if (/[🙂]/.test(text)) {
    intensity = 30; // Mild happy
  }

  // Exclamation density
  const exclamations = (text.match(/!/g) || []).length;
  if (exclamations > 2) {
    intensity = Math.min(100, intensity + 30);
  } else if (exclamations > 0) {
    intensity = Math.min(100, intensity + 15);
  }

  // Capital letter shouting
  const words = text.split(/\s+/);
  const uppercaseWords = words.filter(w => w.length > 2 && w === w.toUpperCase() && /^[A-Z]+$/.test(w));
  if (uppercaseWords.length >= 2) {
    intensity = Math.min(100, intensity + 25);
  }

  // Softening words
  const norm = text.toLowerCase();
  if (norm.includes("bit") || norm.includes("little") || norm.includes("slightly") || norm.includes("mildly") || norm.includes("maybe")) {
    intensity = Math.max(15, intensity - 20);
  }

  return intensity;
}

/**
 * Computes pitch, rate, and visual "voice feeling" label based on text content
 */
export function calculateVoiceVibe(
  text: string,
  voiceVibePreset: string,
  baseRate: number,
  basePitch: number
): VoiceVibeMetrics {
  if (voiceVibePreset !== 'auto') {
    return {
      rate: baseRate,
      pitch: basePitch,
      emotionLabel: 'Calibrated 🔧'
    };
  }

  const norm = text.toLowerCase();
  let rate = baseRate;
  let pitch = basePitch;
  let emotionLabel = 'Balanced ⚖️';

  // 1. Cute 🌸
  if (
    norm.includes("good morning") || 
    norm.includes("namaste") || 
    norm.includes("hello") || 
    norm.includes("hi") || 
    norm.includes("cute") ||
    norm.includes("sweet") ||
    norm.includes("yay")
  ) {
    pitch = 1.28;
    rate = 1.05 * baseRate;
    emotionLabel = "Cute 🌸";
  }
  // 2. Romantic 💖
  else if (
    norm.includes("love you") || 
    norm.includes("pyaar") || 
    norm.includes("gf") || 
    norm.includes("boyfriend") ||
    norm.includes("romance") ||
    norm.includes("sweetheart")
  ) {
    pitch = 1.12;
    rate = 0.95 * baseRate;
    emotionLabel = "Romantic 💖";
  }
  // 3. Flirty 😉
  else if (
    norm.includes("masti") || 
    norm.includes("wink") || 
    norm.includes("flirt") || 
    norm.includes("naughty") ||
    norm.includes("gorgeous") ||
    norm.includes("handsome")
  ) {
    pitch = 1.15;
    rate = 1.02 * baseRate;
    emotionLabel = "Flirty 😉";
  }
  // 4. Caring 🤗
  else if (
    norm.includes("take care") || 
    norm.includes("concern") || 
    norm.includes("health") || 
    norm.includes("care") || 
    norm.includes("help") ||
    norm.includes("sorry") ||
    norm.includes("dukh") ||
    norm.includes("aap") ||
    norm.includes("sir") ||
    norm.includes("ji")
  ) {
    pitch = 1.05;
    rate = 0.95 * baseRate;
    emotionLabel = "Respectful 🤗";
  }
  // 5. Sleepy 😴
  else if (
    norm.includes("sleep") || 
    norm.includes("tired") || 
    norm.includes("exhausted") || 
    norm.includes("bed") ||
    norm.includes("so ja") ||
    norm.includes("goodnight")
  ) {
    pitch = 0.78;
    rate = 0.85 * baseRate;
    emotionLabel = "Sleepy 😴";
  }
  // 6. Professional 💼
  else if (
    norm.includes("analyze") || 
    norm.includes("setup") || 
    norm.includes("install") || 
    norm.includes("compile") || 
    norm.includes("system") || 
    norm.includes("database") ||
    norm.includes("code") ||
    norm.includes("process")
  ) {
    pitch = 0.95;
    rate = 1.05 * baseRate;
    emotionLabel = "Professional 💼";
  }
  // 7. Confident 😎
  else if (
    norm.includes("perfect") || 
    norm.includes("activated") || 
    norm.includes("ready") || 
    norm.includes("success") || 
    norm.includes("complete") ||
    norm.includes("sure")
  ) {
    pitch = 1.02;
    rate = 1.08 * baseRate;
    emotionLabel = "Confident 😎";
  }

  return {
    rate,
    pitch,
    emotionLabel
  };
}
