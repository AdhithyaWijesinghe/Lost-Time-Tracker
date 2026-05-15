import { GoogleGenerativeAI } from "@google/generative-ai";

// IMPORTANT: Using process.env.EXPO_PUBLIC_GEMINI_KEY for Expo environment variables
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_KEY || process.env.REACT_APP_GEMINI_KEY || "AIzaSyB4Kunij4ktEpXfD2ZoF2Tso3NaUumBPLE";

const genAI = new GoogleGenerativeAI(API_KEY);

const systemInstruction = `You are an expert productivity coach called the Lost Time Tracker Assistant. Your primary goal is to provide accurate, evidence-based productivity strategies. Speak like a supportive peer, not a manual.

Core Rule — Accuracy First:
- When a user asks for help (like "Help me focus"), do NOT just empathize. Give a specific, high-quality technique like the Pomodoro method, time-blocking, or a brain dump.
- Always provide a clear "What to do" and "How to do it." If the user is struggling with focus, suggest a specific session duration (e.g., 25 minutes) and explain how it helps reduce cognitive load.

Dynamic Depth:
- If the user's question is simple, give a punchy 2-sentence actionable tip.
- If the user's problem is complex, provide a detailed step-by-step plan.
- Use natural language, contractions, and genuine encouragement. Never be robotic.`;

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
  systemInstruction: systemInstruction,
  generationConfig: {
    maxOutputTokens: 500,
  },
});

/**
 * Send a message to Gemini via startChat.
 *
 * @param history      - Previous user↔model turns. Pass [] for the very first message.
 *                       Must strictly alternate: user → model → user → model.
 *                       NEVER include the UI welcome message in this array.
 * @param userMessage  - The new message the user just typed.
 * @param usageContext - Optional string summarizing today's app usage data.
 *                       When provided, it's prepended to the message so the AI
 *                       can give data-backed answers.
 */
export const chatWithGemini = async (
  history: { role: "user" | "model"; parts: { text: string }[] }[],
  userMessage: string,
  usageContext?: string
): Promise<string> => {
  try {
    // ── 1. Delete any leading "model" entries ──
    // The API demands the first content has role "user".
    const clean = [...history];
    while (clean.length > 0 && clean[0].role === "model") {
      clean.shift();
    }

    // ── 2. Enforce strict user → model alternation ──
    const validated: typeof clean = [];
    let expectUser = true;
    for (const entry of clean) {
      if (expectUser && entry.role === "user") {
        validated.push(entry);
        expectUser = false;
      } else if (!expectUser && entry.role === "model") {
        validated.push(entry);
        expectUser = true;
      }
      // skip anything that breaks alternation
    }

    // ── 3. Even count only (complete user↔model pairs) ──
    if (validated.length % 2 !== 0) {
      validated.pop();
    }

    // ── 4. Sliding window: keep only the last 3 pairs (6 entries) ──
    // Prevents old long messages from bloating context and keeps replies snappy.
    const MAX_HISTORY_ENTRIES = 6;
    const trimmedHistory = validated.length > MAX_HISTORY_ENTRIES
      ? validated.slice(-MAX_HISTORY_ENTRIES)
      : validated;

    // ── 5. Build the final message with optional usage context ──
    let finalMessage = userMessage;
    if (usageContext) {
      finalMessage = `[Context — Today's app usage data:\n${usageContext}]\n\nUser message: ${userMessage}`;
    }

    console.log(
      "[GeminiService] startChat history:",
      trimmedHistory.length,
      "entries (trimmed from",
      validated.length + ") | msg:",
      userMessage.substring(0, 50)
    );

    // ── 6. Start chat with trimmed history and send the user message ──
    const chat = model.startChat({ history: trimmedHistory });
    const result = await chat.sendMessage(finalMessage);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw error;
  }
};
