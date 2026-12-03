export const CHAT_ROLES = ["user", "assistant"] as const;

// The frontend widget repeats the first two (lib/api/chat.ts)
export const MAX_MESSAGES = 12;
export const MAX_USER_CHARS = 1000;
export const MAX_REPLY_CHARS = 4000;

// Per visitor IP, on top of the daily limit for the whole site (CHAT_DAILY_LIMIT)
export const MINUTE_WINDOW_MS = 60 * 1000;
export const MAX_PER_MINUTE = 5;
export const DAY_WINDOW_MS = 24 * 60 * 60 * 1000;
export const MAX_PER_DAY = 40;

// How long the website content given to the model is reused before it is read again
export const KNOWLEDGE_CACHE_MS = 5 * 60 * 1000;
// About 10-15k tokens. Every request sends this, and the free tier limits tokens per minute.
export const MAX_KNOWLEDGE_CHARS = 40_000;

export const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
export const GEMINI_TIMEOUT_MS = 20_000;
// Includes the model's thinking tokens
export const GEMINI_MAX_OUTPUT_TOKENS = 1200;

export const UNAVAILABLE_MESSAGE =
  "The assistant is not available right now. Please use the inquiry form or WhatsApp.";
export const BUSY_MESSAGE =
  "The assistant is very busy right now. Please try again later, or use the inquiry form or WhatsApp.";
