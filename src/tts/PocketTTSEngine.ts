/**
 * Pocket-TTS Frontend Audio Engine
 * 
 * A self-contained, drop-in TTS module that:
 * 1. Sends text to /api/tts (our server proxy)
 * 2. Receives WAV audio response
 * 3. Plays it via Web Audio API (AudioContext) for instant, low-latency playback
 * 4. Provides full queue management for sentence-by-sentence streaming
 * 
 * This module does NOT touch or modify any existing voice/speech code.
 */

// ─── Types ───────────────────────────────────────────────────────────

export interface PocketTTSCallbacks {
  /** Fires when audio playback actually starts */
  onStart?: () => void;
  /** Fires when audio playback ends naturally */
  onEnd?: () => void;
  /** Fires on any error */
  onError?: (error: string) => void;
  /** Fires with estimated word progress (0 to totalWords-1) */
  onWordProgress?: (wordIndex: number, totalWords: number) => void;
}

export interface PocketTTSStatus {
  voiceReference: {
    fileName: string | null;
    exists: boolean;
  };
  pocketTtsOnline: boolean;
  pocketTtsUrl: string;
}

// ─── Internal State ──────────────────────────────────────────────────

let audioContext: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let isCurrentlyPlaying = false;
let wordProgressTimer: ReturnType<typeof setInterval> | null = null;
let abortController: AbortController | null = null;

// Queue state
let sentenceQueue: string[] = [];
let currentQueueIndex = 0;
let isQueueActive = false;
let queueCallbacks: PocketTTSCallbacks = {};

// ─── Helpers ─────────────────────────────────────────────────────────

function getOrCreateAudioContext(): AudioContext {
  if (!audioContext || audioContext.state === "closed") {
    audioContext = new AudioContext();
  }
  // Resume if suspended (browser autoplay policy)
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function cleanupWordProgress() {
  if (wordProgressTimer !== null) {
    clearInterval(wordProgressTimer);
    wordProgressTimer = null;
  }
}

function stopCurrentAudio() {
  cleanupWordProgress();
  if (currentSource) {
    try {
      currentSource.stop();
    } catch {
      // Already stopped
    }
    currentSource.disconnect();
    currentSource = null;
  }
  if (abortController) {
    abortController.abort();
    abortController = null;
  }
  isCurrentlyPlaying = false;
}

/**
 * Estimates words per second based on average speaking rate.
 * Pocket-TTS typically generates at natural speaking speed (~150 WPM).
 */
function estimateWordDuration(totalWords: number, audioDurationSec: number): number {
  if (totalWords <= 0) return 300;
  return (audioDurationSec * 1000) / totalWords;
}

// ─── Core Public API ─────────────────────────────────────────────────

/**
 * Speak a single piece of text using Pocket-TTS voice cloning.
 * Sends text to /api/tts, receives audio, plays via Web Audio API.
 */
export async function pocketSpeak(
  text: string,
  callbacks?: PocketTTSCallbacks
): Promise<void> {
  const cleanText = text.trim();
  if (!cleanText) return;

  // Stop any currently playing audio
  stopCurrentAudio();

  // Create abort controller for this request
  abortController = new AbortController();

  try {
    // Send text to our server proxy
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: cleanText }),
      signal: abortController.signal
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: "Unknown TTS error" }));
      const errMsg = errorData.error || `TTS failed with HTTP ${response.status}`;
      console.error(`[PocketTTS] ${errMsg}`);
      callbacks?.onError?.(errMsg);
      return;
    }

    // Decode the WAV audio response
    const arrayBuffer = await response.arrayBuffer();
    const ctx = getOrCreateAudioContext();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

    // Create and play the audio source
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    currentSource = source;
    isCurrentlyPlaying = true;

    // Word progress estimation
    const words = cleanText.split(/\s+/).filter(w => w.length > 0);
    const totalWords = words.length;
    const msPerWord = estimateWordDuration(totalWords, audioBuffer.duration);
    let currentWordIdx = 0;

    // Fire onStart
    callbacks?.onStart?.();

    // Start word progress tracking
    if (totalWords > 0 && callbacks?.onWordProgress) {
      callbacks.onWordProgress(0, totalWords);
      wordProgressTimer = setInterval(() => {
        currentWordIdx++;
        if (currentWordIdx < totalWords) {
          callbacks.onWordProgress!(currentWordIdx, totalWords);
        } else {
          cleanupWordProgress();
        }
      }, msPerWord);
    }

    // Handle audio end
    source.onended = () => {
      cleanupWordProgress();
      isCurrentlyPlaying = false;
      currentSource = null;
      callbacks?.onEnd?.();
    };

    // Play!
    source.start(0);

  } catch (err: any) {
    if (err.name === "AbortError") {
      // Playback was intentionally stopped
      return;
    }
    const errMsg = err.message || String(err);
    console.error(`[PocketTTS] Error:`, errMsg);
    callbacks?.onError?.(errMsg);
    isCurrentlyPlaying = false;
  }
}

/**
 * Stop all current and queued Pocket-TTS playback immediately.
 */
export function pocketStop(): void {
  // Kill the queue
  isQueueActive = false;
  sentenceQueue = [];
  currentQueueIndex = 0;

  // Stop current audio
  stopCurrentAudio();
}

/**
 * Check if Pocket-TTS is currently playing audio.
 */
export function pocketIsSpeaking(): boolean {
  return isCurrentlyPlaying;
}

/**
 * Queue multiple sentences for sequential playback.
 * Each sentence is sent to Pocket-TTS individually and played in order.
 * Callbacks fire per-sentence for onStart/onEnd and globally for onError.
 */
export async function pocketSpeakQueue(
  sentences: string[],
  callbacks?: PocketTTSCallbacks
): Promise<void> {
  // Clear any existing queue
  pocketStop();

  const validSentences = sentences.map(s => s.trim()).filter(s => s.length > 0);
  if (validSentences.length === 0) return;

  sentenceQueue = validSentences;
  currentQueueIndex = 0;
  isQueueActive = true;
  queueCallbacks = callbacks || {};

  // Start processing the queue
  await processNextInQueue();
}

/**
 * Add a sentence to the active queue (for streaming use).
 * If the queue is idle, starts playback immediately.
 */
export async function pocketAddToQueue(sentence: string): Promise<void> {
  const clean = sentence.trim();
  if (!clean) return;

  // Don't add duplicates
  if (sentenceQueue.includes(clean)) return;

  sentenceQueue.push(clean);

  // If queue wasn't active, start it
  if (!isQueueActive) {
    isQueueActive = true;
    await processNextInQueue();
  }
}

/**
 * Mark the stream as finished — after the last queued sentence plays, fire onEnd.
 */
let streamFinished = false;
export function pocketMarkStreamFinished(): void {
  streamFinished = true;
}

/**
 * Reset the stream finished flag (call before starting a new stream).
 */
export function pocketResetStream(): void {
  streamFinished = false;
  sentenceQueue = [];
  currentQueueIndex = 0;
  isQueueActive = false;
}

// ─── Internal Queue Processor ────────────────────────────────────────

async function processNextInQueue(): Promise<void> {
  if (!isQueueActive) return;

  if (currentQueueIndex >= sentenceQueue.length) {
    // Queue exhausted
    isQueueActive = false;
    if (streamFinished) {
      queueCallbacks.onEnd?.();
    }
    return;
  }

  const sentence = sentenceQueue[currentQueueIndex];

  await pocketSpeak(sentence, {
    onStart: () => {
      queueCallbacks.onStart?.();
    },
    onWordProgress: (idx, total) => {
      queueCallbacks.onWordProgress?.(idx, total);
    },
    onEnd: () => {
      currentQueueIndex++;
      // Small gap between sentences for natural pacing
      setTimeout(() => processNextInQueue(), 50);
    },
    onError: (err) => {
      console.warn(`[PocketTTS] Sentence error, skipping: ${err}`);
      currentQueueIndex++;
      setTimeout(() => processNextInQueue(), 50);
    }
  });
}

// ─── Status / Diagnostics ────────────────────────────────────────────

/**
 * Checks the voice reference status and Pocket-TTS server availability.
 */
export async function pocketGetStatus(): Promise<PocketTTSStatus> {
  try {
    const response = await fetch("/api/tts/voice-status");
    if (!response.ok) {
      return {
        voiceReference: { fileName: null, exists: false },
        pocketTtsOnline: false,
        pocketTtsUrl: "http://localhost:8000/tts"
      };
    }
    return await response.json();
  } catch {
    return {
      voiceReference: { fileName: null, exists: false },
      pocketTtsOnline: false,
      pocketTtsUrl: "http://localhost:8000/tts"
    };
  }
}
