/**
 * Speech Cleaner Utility
 * Removes emojis, formatting, and markdown tags to make the spoken speech sound fluid and ultra-natural.
 */

export function cleanSpeech(text: string): string {
  if (!text) return "";
  return text
    // Remove all emojis, flag icons, and symbol-block emojis
    .replace(/[\u{1F300}-\u{1FAFF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F1E0}-\u{1F1FF}\u{2705}\u{274C}\u{2B50}]/gu, "")
    // Remove markdown symbols, backticks, brackets, curly braces, mathematical signs
    // Explicitly replace symbols listed by user (.,/';][-=) and other junk with clean spacing
    .replace(/[#_*`\[\]\(\)\/\\;:"'<>\+\-=\{\}\[\]|~@\$%\^&\*]/g, " ")
    // Clean up multiple dots or commas (e.g., ... or ,,,) to prevent robotic stutter or infinite pauses
    .replace(/\.{2,}/g, " ")
    .replace(/,{2,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
