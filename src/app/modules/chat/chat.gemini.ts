import httpStatus from "http-status-codes";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/appError";
import {
  BUSY_MESSAGE,
  GEMINI_MAX_OUTPUT_TOKENS,
  GEMINI_TIMEOUT_MS,
  GEMINI_URL,
  UNAVAILABLE_MESSAGE,
} from "./chat.constants";

interface Interaction {
  status?: string;
  steps?: { type: string; content?: { type: string; text?: string }[] }[];
}

const unavailable = () => new AppError(httpStatus.SERVICE_UNAVAILABLE, UNAVAILABLE_MESSAGE);

// Logs must never carry the messages or the API key, so only short reasons are written
const logFailure = (reason: string) => console.error(`Gemini request failed: ${reason}`);

export const askGemini = async (systemInstruction: string, input: string, apiKey: string) => {
  let response: Response;
  let body: Interaction;
  try {
    response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        model: envVars.GEMINI_MODEL,
        // Without this, Google keeps a copy of every interaction
        store: false,
        system_instruction: systemInstruction,
        input: [{ type: "user_input", content: [{ type: "text", text: input }] }],
        generation_config: { max_output_tokens: GEMINI_MAX_OUTPUT_TOKENS, thinking_level: "minimal" },
      }),
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    });
    if (!response.ok) {
      logFailure(`HTTP ${response.status}`);
      // 429 is the free quota running out
      if (response.status === 429) throw new AppError(httpStatus.TOO_MANY_REQUESTS, BUSY_MESSAGE);
      throw unavailable();
    }
    body = (await response.json()) as Interaction;
  } catch (error) {
    if (error instanceof AppError) throw error;
    logFailure(error instanceof Error ? error.name : "unknown error");
    throw unavailable();
  }

  // The answer is in the model_output steps; thought steps are skipped
  const reply = (body.steps ?? [])
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .map((part) => (part.type === "text" ? part.text ?? "" : ""))
    .join("")
    .trim();

  if (!reply) {
    logFailure(`no text, status ${body.status ?? "missing"}`);
    throw unavailable();
  }
  return reply;
};
