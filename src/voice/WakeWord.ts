/**
 * Wake Word Detection Module
 * Scans passive user transcripts for system wake phrases to activate CICI
 */

export const WAKE_WORDS = [
  "wake up",
  "hello cici",
  "hey cici",
  "hey cc",
  "cici",
  "cc",
  "sisi",
  "hello cc"
];

/**
 * Checks if the transcript contains any registered wake words
 */
export function detectWakeWord(transcript: string): boolean {
  if (!transcript) return false;
  const cleanTranscript = transcript.toLowerCase().trim();
  return WAKE_WORDS.some(word => cleanTranscript.includes(word));
}

/**
 * Extracts and returns the spoken command that came AFTER the wake word.
 */
export function extractCommandAfterWakeWord(transcript: string): string {
  const norm = transcript.toLowerCase();
  for (const word of WAKE_WORDS) {
    const idx = norm.indexOf(word);
    if (idx !== -1) {
      return transcript.substring(idx + word.length).trim();
    }
  }
  return transcript;
}
