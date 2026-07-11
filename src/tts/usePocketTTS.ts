/**
 * usePocketTTS — React Hook for Pocket-TTS Voice Cloning
 * 
 * A drop-in React hook that wraps PocketTTSEngine and provides:
 * - speak(text) — generate and play voice-cloned speech
 * - speakSentences(text) — split text into sentences and play sequentially
 * - stop() — immediately stop playback
 * - isSpeaking — reactive speaking state
 * - isAvailable — whether Pocket-TTS is online with a valid voice reference
 * - voiceFileName — the current voice reference file name
 * - status — full diagnostic status
 * 
 * This hook does NOT modify any existing code. Import and use alongside existing TTS.
 * 
 * Usage in App.tsx:
 * ```tsx
 * import { usePocketTTS } from './tts/usePocketTTS';
 * 
 * function App() {
 *   const pocketTTS = usePocketTTS();
 *   
 *   // Speak with cloned voice
 *   pocketTTS.speak("Hello Sir, system is online.");
 *   
 *   // Stop playback
 *   pocketTTS.stop();
 *   
 *   // Check status
 *   if (pocketTTS.isAvailable) { ... }
 * }
 * ```
 */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  pocketSpeak,
  pocketStop,
  pocketIsSpeaking,
  pocketSpeakQueue,
  pocketGetStatus,
  pocketResetStream,
  pocketAddToQueue,
  pocketMarkStreamFinished,
  type PocketTTSCallbacks,
  type PocketTTSStatus
} from "./PocketTTSEngine";

export interface UsePocketTTSReturn {
  /** Speak a single text string using Pocket-TTS voice cloning */
  speak: (text: string, callbacks?: PocketTTSCallbacks) => Promise<void>;
  /** Split text into sentences and speak them sequentially */
  speakSentences: (fullText: string, callbacks?: PocketTTSCallbacks) => Promise<void>;
  /** Add a sentence to the streaming queue (for real-time streaming TTS) */
  addToQueue: (sentence: string) => Promise<void>;
  /** Mark the current stream as finished */
  markStreamFinished: () => void;
  /** Reset stream state for a new session */
  resetStream: () => void;
  /** Immediately stop all playback */
  stop: () => void;
  /** Whether Pocket-TTS is currently playing audio */
  isSpeaking: boolean;
  /** Whether Pocket-TTS server is online and a voice reference exists */
  isAvailable: boolean;
  /** The current voice reference file name */
  voiceFileName: string | null;
  /** Full diagnostic status (updated on mount and after each status check) */
  status: PocketTTSStatus | null;
  /** Manually refresh the status */
  refreshStatus: () => Promise<void>;
}

export function usePocketTTS(): UsePocketTTSReturn {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAvailable, setIsAvailable] = useState(false);
  const [voiceFileName, setVoiceFileName] = useState<string | null>(null);
  const [status, setStatus] = useState<PocketTTSStatus | null>(null);
  const isMountedRef = useRef(true);

  // Check Pocket-TTS status on mount
  const refreshStatus = useCallback(async () => {
    try {
      const s = await pocketGetStatus();
      if (!isMountedRef.current) return;
      setStatus(s);
      setIsAvailable(s.pocketTtsOnline && s.voiceReference.exists);
      setVoiceFileName(s.voiceReference.fileName);
    } catch {
      if (!isMountedRef.current) return;
      setIsAvailable(false);
      setVoiceFileName(null);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    refreshStatus();

    // Poll status every 30 seconds to detect voice file changes
    const interval = setInterval(refreshStatus, 30000);

    return () => {
      isMountedRef.current = false;
      clearInterval(interval);
    };
  }, [refreshStatus]);

  // Speak a single piece of text
  const speak = useCallback(async (text: string, callbacks?: PocketTTSCallbacks) => {
    if (!isMountedRef.current) return;
    setIsSpeaking(true);

    await pocketSpeak(text, {
      onStart: () => {
        if (isMountedRef.current) setIsSpeaking(true);
        callbacks?.onStart?.();
      },
      onEnd: () => {
        if (isMountedRef.current) setIsSpeaking(false);
        callbacks?.onEnd?.();
      },
      onError: (err) => {
        if (isMountedRef.current) setIsSpeaking(false);
        callbacks?.onError?.(err);
      },
      onWordProgress: callbacks?.onWordProgress
    });
  }, []);

  // Split full text into sentences and speak sequentially
  const speakSentences = useCallback(async (fullText: string, callbacks?: PocketTTSCallbacks) => {
    // Clean markdown
    const cleanText = fullText
      .replace(/\*\*|__|[*_`#]/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .trim();

    // Split into sentences
    const sentences = cleanText
      .split(/(?<=[.?!।\n])\s+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    if (sentences.length === 0) return;

    if (!isMountedRef.current) return;
    setIsSpeaking(true);

    await pocketSpeakQueue(sentences, {
      onStart: () => {
        if (isMountedRef.current) setIsSpeaking(true);
        callbacks?.onStart?.();
      },
      onEnd: () => {
        if (isMountedRef.current) setIsSpeaking(false);
        callbacks?.onEnd?.();
      },
      onError: (err) => {
        if (isMountedRef.current) setIsSpeaking(false);
        callbacks?.onError?.(err);
      },
      onWordProgress: callbacks?.onWordProgress
    });
  }, []);

  // Add to streaming queue
  const addToQueue = useCallback(async (sentence: string) => {
    if (!isMountedRef.current) return;
    setIsSpeaking(true);
    await pocketAddToQueue(sentence);
  }, []);

  // Mark stream finished
  const markStreamFinished = useCallback(() => {
    pocketMarkStreamFinished();
  }, []);

  // Reset stream
  const resetStream = useCallback(() => {
    pocketResetStream();
    if (isMountedRef.current) setIsSpeaking(false);
  }, []);

  // Stop all playback
  const stop = useCallback(() => {
    pocketStop();
    if (isMountedRef.current) setIsSpeaking(false);
  }, []);

  return {
    speak,
    speakSentences,
    addToQueue,
    markStreamFinished,
    resetStream,
    stop,
    isSpeaking,
    isAvailable,
    voiceFileName,
    status,
    refreshStatus
  };
}
