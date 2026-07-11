/**
 * Pocket-TTS Server Proxy Route
 * 
 * Provides a POST /api/tts endpoint that:
 * 1. Accepts { text: string } JSON from the frontend
 * 2. Scans the project's /voice directory for the voice reference audio file
 * 3. Sends text + audio_prompt to Pocket-TTS at http://localhost:8000/tts
 * 4. Streams the generated WAV audio back to the frontend
 * 
 * Also provides GET /api/tts/voice-status for diagnostics.
 * 
 * This is a standalone Express Router — no existing files are modified.
 */

import { Router } from "express";
import fs from "fs";
import path from "path";

const VOICE_DIR = path.resolve(process.cwd(), "voice");
const POCKET_TTS_URL = "http://localhost:8000/tts";

// Supported audio extensions for voice reference
const AUDIO_EXTENSIONS = new Set([
  ".wav", ".mp3", ".ogg", ".flac", ".m4a", ".aac", ".webm", ".opus"
]);

/**
 * Scans the /voice directory and returns the path to the voice reference audio file.
 * If multiple files exist, picks the most recently modified one.
 * Returns null if no valid audio file is found.
 */
function getVoiceReferencePath(): { filePath: string; fileName: string } | null {
  if (!fs.existsSync(VOICE_DIR)) {
    console.warn("[TTS Proxy] Voice directory does not exist:", VOICE_DIR);
    return null;
  }

  const entries = fs.readdirSync(VOICE_DIR, { withFileTypes: true });
  const audioFiles: { name: string; mtime: number }[] = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!AUDIO_EXTENSIONS.has(ext)) continue;

    const fullPath = path.join(VOICE_DIR, entry.name);
    try {
      const stat = fs.statSync(fullPath);
      audioFiles.push({ name: entry.name, mtime: stat.mtimeMs });
    } catch {
      // Skip files we can't stat
    }
  }

  if (audioFiles.length === 0) {
    return null;
  }

  // Sort by modification time descending — most recent first
  audioFiles.sort((a, b) => b.mtime - a.mtime);
  const chosen = audioFiles[0];

  return {
    filePath: path.join(VOICE_DIR, chosen.name),
    fileName: chosen.name
  };
}

export const ttsRouter = Router();

/**
 * GET /api/tts/voice-status
 * Returns info about the current voice reference file and Pocket-TTS reachability.
 */
ttsRouter.get("/api/tts/voice-status", async (_req, res) => {
  const voiceRef = getVoiceReferencePath();

  let pocketTtsOnline = false;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const resp = await fetch(POCKET_TTS_URL.replace("/tts", "/"), { 
      signal: controller.signal,
      method: "GET"
    }).catch(() => null);
    clearTimeout(timeout);
    pocketTtsOnline = resp !== null && resp.ok;
  } catch {
    pocketTtsOnline = false;
  }

  res.json({
    voiceReference: voiceRef
      ? { fileName: voiceRef.fileName, filePath: voiceRef.filePath, exists: true }
      : { fileName: null, filePath: null, exists: false },
    pocketTtsUrl: POCKET_TTS_URL,
    pocketTtsOnline,
    voiceDir: VOICE_DIR
  });
});

/**
 * POST /api/tts
 * Accepts { text: string } JSON body.
 * Sends text + voice reference to Pocket-TTS and streams back the generated audio.
 */
ttsRouter.post("/api/tts", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ error: "Missing or empty 'text' field in request body." });
    }

    // Step 1: Find voice reference
    const voiceRef = getVoiceReferencePath();
    if (!voiceRef) {
      return res.status(400).json({
        error: "No voice reference audio file found in the /voice directory. Please place a .wav or .mp3 voice sample in the 'voice' folder."
      });
    }

    console.log(`[TTS Proxy] Using voice reference: ${voiceRef.fileName}`);
    console.log(`[TTS Proxy] Text: "${text.substring(0, 80)}${text.length > 80 ? '...' : ''}"`);

    // Step 2: Read the voice reference file
    const audioBuffer = fs.readFileSync(voiceRef.filePath);

    // Step 3: Build multipart/form-data manually using the Blob API (Node 18+)
    const formData = new FormData();
    formData.append("text", text.trim());

    // Determine MIME type from extension
    const ext = path.extname(voiceRef.fileName).toLowerCase();
    const mimeMap: Record<string, string> = {
      ".wav": "audio/wav",
      ".mp3": "audio/mpeg",
      ".ogg": "audio/ogg",
      ".flac": "audio/flac",
      ".m4a": "audio/mp4",
      ".aac": "audio/aac",
      ".webm": "audio/webm",
      ".opus": "audio/opus"
    };
    const mimeType = mimeMap[ext] || "audio/wav";

    const audioBlob = new Blob([audioBuffer], { type: mimeType });
    formData.append("audio_prompt", audioBlob, voiceRef.fileName);

    // Step 4: Send to Pocket-TTS
    const startTime = Date.now();
    console.log(`[TTS Proxy] Sending request to Pocket-TTS at ${POCKET_TTS_URL}...`);

    const ttsResponse = await fetch(POCKET_TTS_URL, {
      method: "POST",
      body: formData
    });

    const elapsed = Date.now() - startTime;

    if (!ttsResponse.ok) {
      const errorBody = await ttsResponse.text().catch(() => "Unknown error");
      console.error(`[TTS Proxy] Pocket-TTS returned ${ttsResponse.status}: ${errorBody}`);
      return res.status(502).json({
        error: `Pocket-TTS returned HTTP ${ttsResponse.status}`,
        details: errorBody
      });
    }

    console.log(`[TTS Proxy] Pocket-TTS responded in ${elapsed}ms`);

    // Step 5: Stream the audio response back to the frontend
    const contentType = ttsResponse.headers.get("content-type") || "audio/wav";
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("X-TTS-Voice-Reference", voiceRef.fileName);
    res.setHeader("X-TTS-Latency-Ms", String(elapsed));

    // Get the response as an ArrayBuffer and pipe it
    const audioData = await ttsResponse.arrayBuffer();
    res.send(Buffer.from(audioData));

  } catch (err: any) {
    console.error("[TTS Proxy] Error:", err);

    // Differentiate network errors (Pocket-TTS down) from other errors
    if (err.cause?.code === "ECONNREFUSED" || err.message?.includes("ECONNREFUSED")) {
      return res.status(503).json({
        error: "Pocket-TTS server is not running. Please start it at http://localhost:8000",
        details: err.message
      });
    }

    res.status(500).json({
      error: "TTS proxy encountered an internal error.",
      details: err.message || String(err)
    });
  }
});
