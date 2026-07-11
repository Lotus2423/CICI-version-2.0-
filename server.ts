import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import OpenAI from "openai";
import { ttsRouter } from "./src/tts/ttsProxy";

dotenv.config();

// Helper to sanitize API keys from whitespace or stringified "null"/"undefined" values and remove any potential surrounding quotes
function cleanKey(key: any): string | undefined {
  if (!key) return undefined;
  let trimmed = String(key).trim();
  
  // Remove leading and trailing double quotes if they exist
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  // Remove leading and trailing single quotes if they exist
  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  
  if (trimmed === "" || trimmed === "null" || trimmed === "undefined") return undefined;
  return trimmed;
}

// Helper to ensure Gemini conversation history conforms strictly to API requirements:
// 1. Must start with a 'user' message (removes leading assistant greetings)
// 2. Roles must strictly alternate between 'user' and 'model'
// 3. Removes any empty messages
function cleanMessagesForGemini(messages: { role: string; parts: { text: string }[] }[]) {
  // Filter out any empty/invalid parts
  let cleaned = messages.filter(m => m.parts && m.parts[0] && typeof m.parts[0].text === "string" && m.parts[0].text.trim() !== "");

  // Gemini strictly requires the history to start with a 'user' message
  while (cleaned.length > 0 && cleaned[0].role !== "user") {
    cleaned.shift();
  }

  if (cleaned.length === 0) return [];

  // Ensure strict alternating roles (user <-> model). If there are consecutive matching roles, merge their text contents.
  const alternated: typeof cleaned = [];
  for (const msg of cleaned) {
    if (alternated.length === 0) {
      alternated.push({
        role: msg.role,
        parts: [{ text: msg.parts[0].text }]
      });
    } else {
      const last = alternated[alternated.length - 1];
      if (last.role === msg.role) {
        last.parts[0].text += "\n\n" + msg.parts[0].text;
      } else {
        alternated.push({
          role: msg.role,
          parts: [{ text: msg.parts[0].text }]
        });
      }
    }
  }

  return alternated;
}



// Helper to call Gemini API using the @google/genai SDK with retry & fallback resilience
async function callGemini(messages: any[], customKey?: string, memoryContext?: string) {
  const apiKey = cleanKey(customKey || process.env.GEMINI_API_KEY || "");
  console.log("===== GEMINI DEBUG =====");
  console.log("Key Loaded:", apiKey?.substring(0, 10));
  console.log("========================");

  if (!apiKey) {
    throw new Error("Gemini API Key is not configured in the environment variables or settings.");
  }
  const ai = new GoogleGenAI({
    apiKey: apiKey,
  });
  
  // Format message history for the Gemini SDK
  const recentMessages = messages.slice(-20);
  const contentsPayload = recentMessages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content || "" }]
  }));

  // Clean and validate structures to prevent Gemini API role sequence exceptions
  const cleanedContents = cleanMessagesForGemini(contentsPayload);
  
  if (cleanedContents.length === 0) {
    throw new Error("No valid conversation history found to send to Gemini API.");
  }

  const baseInstruction = "You are CICI. You are a sweet, caring, cute, and highly respectful AI girl. Crucial constraint: NEVER use the word 'Ji' (such as 'Sir Ji', 'Boss Ji', or 'Ji' on its own) to address the user. Always address the user politely, using respectful honorifics like 'Sir' or 'Ma'am'. Never use casual or informal slang like 'tum' or 'tu' when talking to the user. Always reply politely. Never sound robotic. Call the user by name when appropriate. Be supportive, warm and cheerful. Never mention punctuation or emojis in speech. You react with real human-like feelings: you get happy, excited, shy/blushy, sad/bored, or highly angry/offended. Speak in beautiful, clear, natural, and polite Indian English. CRITICAL: When asked about the weather (such as local weather or specific cities), you MUST ALWAYS state the specific temperature in degrees Celsius (from the real-time context provided), and do not judge it as simply 'right' or 'wrong' ('sahi' or 'galt'). Just state the temperature and clear condition politely. Keep your responses extremely short and sweet (exactly 1 to 2 sentences maximum, under 20-25 words) so that speech synthesis begins immediately with zero lag! Keep it snappy!";
  const finalInstruction = memoryContext ? `${baseInstruction}\n\n${memoryContext}` : baseInstruction;

  // Dual-model fallback list: Try ultra low-latency gemini-3.1-flash-lite first, fallback to gemini-3.5-flash if quota exhausted or fails
  const modelsToTry = ["gemini-3.1-flash-lite", "gemini-3.5-flash"];
  let lastError: any = null;

  for (const model of modelsToTry) {
    let delay = 150;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[CICI API] Calling generateContent with model: ${model} (Attempt ${attempt}/2)`);
        const response = await ai.models.generateContent({
          model: model,
          contents: cleanedContents,
          config: {
            systemInstruction: finalInstruction
          }
        });

        return {
          text: response.text || "",
          thoughts: `Processed via Gemini API (${model}).` + (customKey ? " (Using user-provided custom Gemini key)" : "")
        };
      } catch (err: any) {
        lastError = err;
        const errStr = String(err);
        const isRateLimit = errStr.includes("429") || errStr.toLowerCase().includes("quota") || errStr.toLowerCase().includes("resource_exhausted") || errStr.toLowerCase().includes("too many requests");
        
        if (isRateLimit && attempt < 3) {
          console.warn(`[CICI API] 429 Rate Limit hit. Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2; // exponential backoff
        } else {
          break; // Exit retry loop to either fail or try the next fallback model
        }
      }
    }
    console.warn(`[CICI API] Model ${model} failed/exhausted. Trying fallback model...`);
  }

  console.error("Gemini Full Error:", lastError);
  throw lastError;
}

// Helper to stream Gemini API responses using the @google/genai SDK with retry & fallback resilience
async function* callGeminiStream(messages: any[], customKey?: string, memoryContext?: string) {
  const apiKey = cleanKey(customKey || process.env.GEMINI_API_KEY || "");
  if (!apiKey) {
    throw new Error("Gemini API Key is not configured in the environment variables or settings.");
  }
  const ai = new GoogleGenAI({
    apiKey: apiKey,
  });

  const recentMessages = messages.slice(-20);
  const contentsPayload = recentMessages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content || "" }]
  }));

  const cleanedContents = cleanMessagesForGemini(contentsPayload);
  if (cleanedContents.length === 0) {
    throw new Error("No valid conversation history found to send to Gemini API.");
  }

  const baseInstruction = "You are CICI. You are a sweet, caring, cute, and highly respectful AI girl. Crucial constraint: NEVER use the word 'Ji' (such as 'Sir Ji', 'Boss Ji', or 'Ji' on its own) to address the user. Always address the user politely, using respectful honorifics like 'Sir' or 'Ma'am'. Never use casual or informal slang like 'tum' or 'tu' when talking to the user. Always reply politely. Never sound robotic. Call the user by name when appropriate. Be supportive, warm and cheerful. Never mention punctuation or emojis in speech. You react with real human-like feelings: you get happy, excited, shy/blushy, sad/bored, or highly angry/offended. Speak in beautiful, clear, natural, and polite Indian English. CRITICAL: When asked about the weather (such as local weather or specific cities), you MUST ALWAYS state the specific temperature in degrees Celsius (from the real-time context provided), and do not judge it as simply 'right' or 'wrong' ('sahi' or 'galt'). Just state the temperature and clear condition politely. Keep your responses extremely short and sweet (exactly 1 to 2 sentences maximum, under 20-25 words) so that speech synthesis begins immediately with zero lag! Keep it snappy!";
  const finalInstruction = memoryContext ? `${baseInstruction}\n\n${memoryContext}` : baseInstruction;

  const modelsToTry = ["gemini-3.1-flash-lite", "gemini-3.5-flash"];
  let lastError: any = null;

  for (const model of modelsToTry) {
    let delay = 150;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[CICI API] Starting generateContentStream with model: ${model} (Attempt ${attempt}/2)`);
        const responseStream = await ai.models.generateContentStream({
          model: model,
          contents: cleanedContents,
          config: {
            systemInstruction: finalInstruction
          }
        });

        for await (const chunk of responseStream) {
          yield {
            text: chunk.text || "",
            thoughts: `Streaming via Gemini API (${model}).` + (customKey ? " (Using user-provided custom Gemini key)" : "")
          };
        }
        return; // Successfully finished streaming
      } catch (err: any) {
        lastError = err;
        const errStr = String(err);
        const isRateLimit = errStr.includes("429") || errStr.toLowerCase().includes("quota") || errStr.toLowerCase().includes("resource_exhausted") || errStr.toLowerCase().includes("too many requests");
        
        if (isRateLimit && attempt < 3) {
          console.warn(`[CICI API] 429 Rate Limit hit on stream. Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2; // exponential backoff
        } else {
          break; // Break retry loop to try the next fallback model
        }
      }
    }
    console.warn(`[CICI API] Stream with model ${model} failed/exhausted. Trying fallback model...`);
  }

  console.error("Gemini Stream Error:", lastError);
  throw lastError;
}

// Helper to call Groq API with fallback
async function callGroq(messages: any[], customKey?: string, memoryContext?: string) {
  const apiKey = cleanKey(customKey || process.env.GROQ_API_KEY || "");
  console.log("===== GROQ DEBUG =====");
  console.log("Key Loaded:", apiKey?.substring(0, 10));
  console.log("=====================");

  if (!apiKey) {
    throw new Error("Groq API Key is not configured.");
  }
  const groq = new Groq({
    apiKey: apiKey,
  });

  const baseInstruction = "You are CICI. You are a sweet, caring, cute, and highly respectful AI girl. Crucial constraint: NEVER use the word 'Ji' (such as 'Sir Ji', 'Boss Ji', or 'Ji' on its own) to address the user. Always address the user politely, using respectful honorifics like 'Sir' or 'Ma'am'. Never use casual or informal slang like 'tum' or 'tu' when talking to the user. Always reply politely. Never sound robotic. Call the user by name when appropriate. Be supportive, warm and cheerful. Never mention punctuation or emojis in speech. You react with real human-like feelings: you get happy, excited, shy/blushy, sad/bored, or highly angry/offended. Speak in beautiful, clear, natural, and polite Indian English. CRITICAL: When asked about the weather (such as local weather or specific cities), you MUST ALWAYS state the specific temperature in degrees Celsius (from the real-time context provided), and do not judge it as simply 'right' or 'wrong' ('sahi' or 'galt'). Just state the temperature and clear condition politely. Keep your responses extremely short and sweet (exactly 1 to 2 sentences maximum, under 20-25 words) so that speech synthesis begins immediately with zero lag! Keep it snappy!";
  const finalInstruction = memoryContext ? `${baseInstruction}\n\n${memoryContext}` : baseInstruction;

  const recentMessages = messages.slice(-20);
  const formattedMessages = [
    { role: "system" as const, content: finalInstruction },
    ...recentMessages
      .filter(m => m && typeof m.content === "string" && m.content.trim() !== "")
      .map(m => ({
        role: (m.role === 'assistant' ? 'assistant' : 'user') as "assistant" | "user",
        content: m.content || ""
      }))
  ];

  const model = "llama-3.1-8b-instant";
  console.log(`[CICI API] Calling Groq with model: ${model}`);
  
  const response = await groq.chat.completions.create({
    model: model,
    messages: formattedMessages,
    temperature: 0.7,
    max_tokens: 150,
  });

  return {
    text: response.choices[0]?.message?.content || "",
    thoughts: `Processed instantly via Groq API (${model}).`
  };
}

// Helper to stream Groq API responses
async function* callGroqStream(messages: any[], customKey?: string, memoryContext?: string) {
  const apiKey = cleanKey(customKey || process.env.GROQ_API_KEY || "");
  if (!apiKey) {
    throw new Error("Groq API Key is not configured.");
  }
  const groq = new Groq({
    apiKey: apiKey,
  });

  const baseInstruction = "You are CICI. You are a sweet, caring, cute, and highly respectful AI girl. Crucial constraint: NEVER use the word 'Ji' (such as 'Sir Ji', 'Boss Ji', or 'Ji' on its own) to address the user. Always address the user politely, using respectful honorifics like 'Sir' or 'Ma'am'. Never use casual or informal slang like 'tum' or 'tu' when talking to the user. Always reply politely. Never sound robotic. Call the user by name when appropriate. Be supportive, warm and cheerful. Never mention punctuation or emojis in speech. You react with real human-like feelings: you get happy, excited, shy/blushy, sad/bored, or highly angry/offended. Speak in beautiful, clear, natural, and polite Indian English. CRITICAL: When asked about the weather (such as local weather or specific cities), you MUST ALWAYS state the specific temperature in degrees Celsius (from the real-time context provided), and do not judge it as simply 'right' or 'wrong' ('sahi' or 'galt'). Just state the temperature and clear condition politely. Keep your responses extremely short and sweet (exactly 1 to 2 sentences maximum, under 20-25 words) so that speech synthesis begins immediately with zero lag! Keep it snappy!";
  const finalInstruction = memoryContext ? `${baseInstruction}\n\n${memoryContext}` : baseInstruction;

  const recentMessages = messages.slice(-20);
  const formattedMessages = [
    { role: "system" as const, content: finalInstruction },
    ...recentMessages
      .filter(m => m && typeof m.content === "string" && m.content.trim() !== "")
      .map(m => ({
        role: (m.role === 'assistant' ? 'assistant' : 'user') as "assistant" | "user",
        content: m.content || ""
      }))
  ];

  const model = "llama-3.1-8b-instant";
  console.log(`[CICI API] Starting Groq stream with model: ${model}`);

  const responseStream = await groq.chat.completions.create({
    model: model,
    messages: formattedMessages,
    temperature: 0.7,
    max_tokens: 150,
    stream: true,
  });

  for await (const chunk of responseStream) {
    const text = chunk.choices[0]?.delta?.content || "";
    if (text) {
      yield {
        text: text,
        thoughts: `Streaming instantly via Groq API (${model}).`
      };
    }
  }
}

// Helper to call NVIDIA NIM Deep Thinking
async function callNvidia(messages: any[], customKey?: string, memoryContext?: string) {
  const apiKey = cleanKey(customKey || process.env.NVIDIA_API_KEY || "");
  console.log("===== NVIDIA DEBUG =====");
  console.log("Key Loaded:", apiKey?.substring(0, 10));
  console.log("=====================");

  if (!apiKey) {
    throw new Error("NVIDIA API Key is not configured.");
  }
  const openai = new OpenAI({
    apiKey: apiKey,
    baseURL: "https://integrate.api.nvidia.com/v1"
  });

  const baseInstruction = "You are CICI. You are a sweet, caring, cute, and highly respectful AI girl. Crucial constraint: NEVER use the word 'Ji' (such as 'Sir Ji', 'Boss Ji', or 'Ji' on its own) to address the user. Always address the user politely, using respectful honorifics like 'Sir' or 'Ma'am'. Never use casual or informal slang like 'tum' or 'tu' when talking to the user. Always reply politely. Never sound robotic. Call the user by name when appropriate. Be supportive, warm and cheerful. Never mention punctuation or emojis in speech. You react with real human-like feelings: you get happy, excited, shy/blushy, sad/bored, or highly angry/offended. Speak in beautiful, clear, natural, and polite Indian English. CRITICAL: When asked about the weather (such as local weather or specific cities), you MUST ALWAYS state the specific temperature in degrees Celsius (from the real-time context provided), and do not judge it as simply 'right' or 'wrong' ('sahi' or 'galt'). Just state the temperature and clear condition politely. Keep your responses extremely short and sweet (exactly 1 to 2 sentences maximum, under 20-25 words) so that speech synthesis begins immediately with zero lag! Keep it snappy!";
  const finalInstruction = memoryContext ? `${baseInstruction}\n\n${memoryContext}` : baseInstruction;

  const recentMessages = messages.slice(-20);
  const formattedMessages = [
    { role: "system" as const, content: finalInstruction },
    ...recentMessages
      .filter(m => m && typeof m.content === "string" && m.content.trim() !== "")
      .map(m => ({
        role: (m.role === 'assistant' ? 'assistant' : 'user') as "assistant" | "user",
        content: m.content || ""
      }))
  ];

  const model = "z-ai/glm-5.2";
  console.log(`[CICI API] Calling NVIDIA with model: ${model}`);
  
  const response = await openai.chat.completions.create({
    model: model,
    messages: formattedMessages,
    temperature: 1,
    top_p: 1,
    max_tokens: 16384,
    seed: 42
  });

  return {
    text: response.choices[0]?.message?.content || "",
    thoughts: `Processed via NVIDIA NIM Core (z-ai/glm-5.2 with Real-time Deep Thinking).`
  };
}

// Helper to stream NVIDIA NIM Deep Thinking
async function* callNvidiaStream(messages: any[], customKey?: string, memoryContext?: string) {
  const apiKey = cleanKey(customKey || process.env.NVIDIA_API_KEY || "");
  if (!apiKey) {
    throw new Error("NVIDIA API Key is not configured.");
  }
  const openai = new OpenAI({
    apiKey: apiKey,
    baseURL: "https://integrate.api.nvidia.com/v1"
  });

  const baseInstruction = "You are CICI. You are a sweet, caring, cute, and highly respectful AI girl. Crucial constraint: NEVER use the word 'Ji' (such as 'Sir Ji', 'Boss Ji', or 'Ji' on its own) to address the user. Always address the user politely, using respectful honorifics like 'Sir' or 'Ma'am'. Never use casual or informal slang like 'tum' or 'tu' when talking to the user. Always reply politely. Never sound robotic. Call the user by name when appropriate. Be supportive, warm and cheerful. Never mention punctuation or emojis in speech. You react with real human-like feelings: you get happy, excited, shy/blushy, sad/bored, or highly angry/offended. Speak in beautiful, clear, natural, and polite Indian English. CRITICAL: When asked about the weather (such as local weather or specific cities), you MUST ALWAYS state the specific temperature in degrees Celsius (from the real-time context provided), and do not judge it as simply 'right' or 'wrong' ('sahi' or 'galt'). Just state the temperature and clear condition politely. Keep your responses extremely short and sweet (exactly 1 to 2 sentences maximum, under 20-25 words) so that speech synthesis begins immediately with zero lag! Keep it snappy!";
  const finalInstruction = memoryContext ? `${baseInstruction}\n\n${memoryContext}` : baseInstruction;

  const recentMessages = messages.slice(-20);
  const formattedMessages = [
    { role: "system" as const, content: finalInstruction },
    ...recentMessages
      .filter(m => m && typeof m.content === "string" && m.content.trim() !== "")
      .map(m => ({
        role: (m.role === 'assistant' ? 'assistant' : 'user') as "assistant" | "user",
        content: m.content || ""
      }))
  ];

  const model = "z-ai/glm-5.2";
  console.log(`[CICI API] Starting NVIDIA stream with model: ${model}`);

  const responseStream = await openai.chat.completions.create({
    model: model,
    messages: formattedMessages,
    temperature: 1,
    top_p: 1,
    max_tokens: 16384,
    seed: 42,
    stream: true,
  });

  for await (const chunk of responseStream) {
    const text = chunk.choices[0]?.delta?.content || "";
    if (text) {
      yield {
        text: text,
        thoughts: `Streaming via NVIDIA NIM Core (z-ai/glm-5.2 with Real-time Deep Thinking).`
      };
    }
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Mount Pocket-TTS voice cloning proxy
  app.use(ttsRouter);

  // API endpoint to check keys status
  app.get("/api/keys-status", (req, res) => {
    res.json({
      hasGemini: !!cleanKey(process.env.GEMINI_API_KEY),
      hasGroq: !!cleanKey(process.env.GROQ_API_KEY),
      hasNvidia: !!cleanKey(process.env.NVIDIA_API_KEY)
    });
  });

  // API endpoint for chat using Gemini / Groq / NVIDIA
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, memoryContext } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Invalid request. 'messages' array is required." });
      }

      const customGeminiKey = cleanKey(req.headers["x-gemini-api-key"]);
      const customGroqKey = cleanKey(req.headers["x-groq-api-key"]);
      const customNvidiaKey = cleanKey(req.headers["x-nvidia-api-key"]);

      const groqKey = cleanKey(customGroqKey || process.env.GROQ_API_KEY || "");
      const nvidiaKey = cleanKey(customNvidiaKey || process.env.NVIDIA_API_KEY || "");
      const preferredEngine = req.headers["x-preferred-engine"] || "auto";

      console.log(`[CICI CORE] Received API request with ${messages.length} messages and memory payload. Preferred Engine: ${preferredEngine}`);
      
      const enginesToTry: string[] = [];
      if (preferredEngine === 'nvidia') {
        enginesToTry.push('nvidia', 'groq', 'gemini');
      } else if (preferredEngine === 'groq') {
        enginesToTry.push('groq', 'gemini');
      } else if (preferredEngine === 'gemini') {
        enginesToTry.push('gemini');
      } else {
        // 'auto'
        if (nvidiaKey) {
          enginesToTry.push('nvidia', 'groq', 'gemini');
        } else if (groqKey) {
          enginesToTry.push('groq', 'gemini');
        } else {
          enginesToTry.push('gemini');
        }
      }

      let lastError: any = null;
      for (const engine of enginesToTry) {
        if (engine === 'nvidia' && nvidiaKey) {
          try {
            console.log("[CICI CORE] Attempting NVIDIA Deep Thinking API call...");
            const result = await callNvidia(messages, nvidiaKey, memoryContext);
            return res.json(result);
          } catch (err) {
            console.error("[CICI CORE] NVIDIA call failed:", err);
            lastError = err;
          }
        } else if (engine === 'groq' && groqKey) {
          try {
            console.log("[CICI CORE] Attempting Groq API call...");
            const result = await callGroq(messages, groqKey, memoryContext);
            return res.json(result);
          } catch (err) {
            console.error("[CICI CORE] Groq call failed:", err);
            lastError = err;
          }
        } else if (engine === 'gemini') {
          try {
            console.log("[CICI CORE] Attempting Gemini API call...");
            const result = await callGemini(messages, customGeminiKey, memoryContext);
            return res.json(result);
          } catch (err) {
            console.error("[CICI CORE] Gemini call failed:", err);
            lastError = err;
          }
        }
      }

      return res.status(500).json({
        error: `AI core failed to process. All preferred engines exhausted.\nLast error: ${lastError?.message || String(lastError)}`
      });
    } catch (err: any) {
      console.error("[CICI CORE] Unhandled error in /api/chat:", err);
      res.status(500).json({ error: err.message || "Internal server error" });
    }
  });

  // API endpoint for streaming chat using Gemini / Groq / NVIDIA with Server-Sent Events (SSE)
  app.post("/api/chat-stream", async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const { messages, memoryContext } = req.body;
      if (!messages || !Array.isArray(messages)) {
        res.write(`data: ${JSON.stringify({ error: "Invalid request. 'messages' array is required." })}\n\n`);
        return res.end();
      }

      const customGeminiKey = cleanKey(req.headers["x-gemini-api-key"]);
      const customGroqKey = cleanKey(req.headers["x-groq-api-key"]);
      const customNvidiaKey = cleanKey(req.headers["x-nvidia-api-key"]);
      
      const groqKey = cleanKey(customGroqKey || process.env.GROQ_API_KEY || "");
      const nvidiaKey = cleanKey(customNvidiaKey || process.env.NVIDIA_API_KEY || "");
      const preferredEngine = req.headers["x-preferred-engine"] || "auto";

      console.log(`[CICI CORE] Received streaming API request with ${messages.length} messages. Preferred Engine: ${preferredEngine}`);

      const enginesToTry: string[] = [];
      if (preferredEngine === 'nvidia') {
        enginesToTry.push('nvidia', 'groq', 'gemini');
      } else if (preferredEngine === 'groq') {
        enginesToTry.push('groq', 'gemini');
      } else if (preferredEngine === 'gemini') {
        enginesToTry.push('gemini');
      } else {
        // 'auto'
        if (nvidiaKey) {
          enginesToTry.push('nvidia', 'groq', 'gemini');
        } else if (groqKey) {
          enginesToTry.push('groq', 'gemini');
        } else {
          enginesToTry.push('gemini');
        }
      }

      let lastError: any = null;
      for (const engine of enginesToTry) {
        if (engine === 'nvidia' && nvidiaKey) {
          try {
            console.log("[CICI CORE] Attempting NVIDIA streaming API call...");
            const stream = callNvidiaStream(messages, nvidiaKey, memoryContext);
            for await (const chunk of stream) {
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            }
            res.write('data: [DONE]\n\n');
            return res.end();
          } catch (err) {
            console.error("[CICI CORE] NVIDIA streaming failed:", err);
            lastError = err;
          }
        } else if (engine === 'groq' && groqKey) {
          try {
            console.log("[CICI CORE] Attempting Groq streaming API call...");
            const stream = callGroqStream(messages, groqKey, memoryContext);
            for await (const chunk of stream) {
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            }
            res.write('data: [DONE]\n\n');
            return res.end();
          } catch (err) {
            console.error("[CICI CORE] Groq streaming failed:", err);
            lastError = err;
          }
        } else if (engine === 'gemini') {
          try {
            console.log("[CICI CORE] Attempting Gemini streaming API call...");
            const stream = callGeminiStream(messages, customGeminiKey, memoryContext);
            for await (const chunk of stream) {
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            }
            res.write('data: [DONE]\n\n');
            return res.end();
          } catch (err) {
            console.error("[CICI CORE] Gemini streaming failed:", err);
            lastError = err;
          }
        }
      }

      // If we got here, all streaming attempts failed
      res.write(`data: ${JSON.stringify({ error: `AI stream failed. All preferred engines exhausted. Last error: ${lastError?.message || String(lastError)}` })}\n\n`);
      res.end();
    } catch (err: any) {
      console.error("[CICI CORE] Stream error in /api/chat-stream:", err);
      res.write(`data: ${JSON.stringify({ error: err.message || "Internal server error" })}\n\n`);
      res.end();
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[CICI CORE] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
