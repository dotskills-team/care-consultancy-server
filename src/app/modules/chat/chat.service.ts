import httpStatus from "http-status-codes";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/appError";
import { BUSY_MESSAGE, MAX_REPLY_CHARS, UNAVAILABLE_MESSAGE } from "./chat.constants";
import { askGemini } from "./chat.gemini";
import { IChatMessage } from "./chat.interface";
import { buildKnowledge } from "./chat.knowledge";
import { replyLanguage } from "./chat.language";
import { buildInput, buildSystemInstruction } from "./chat.prompt";
import { redact } from "./chat.redact";
import { ChatUsage } from "./chatUsage.model";

const isEnabled = () => Boolean(envVars.GEMINI_API_KEY) && envVars.CHAT_DAILY_LIMIT > 0;

// Google's daily quota resets at midnight Pacific time, so the days here follow it
const quotaDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());

// Counted before the call, in one atomic step, so parallel requests cannot pass the limit.
// A call that then fails still counts.
const takeFromDailyLimit = async () => {
  const usage = await ChatUsage.findOneAndUpdate(
    { day: quotaDay() },
    { $inc: { count: 1 } },
    { upsert: true, new: true },
  );
  if (!usage || usage.count > envVars.CHAT_DAILY_LIMIT) {
    throw new AppError(httpStatus.TOO_MANY_REQUESTS, BUSY_MESSAGE);
  }
};

const reply = async (messages: IChatMessage[]) => {
  const apiKey = envVars.GEMINI_API_KEY;
  if (!apiKey || !isEnabled()) {
    throw new AppError(httpStatus.SERVICE_UNAVAILABLE, UNAVAILABLE_MESSAGE);
  }

  const safe = messages.map((m) => ({ role: m.role, text: redact(m.text) }));
  const knowledge = await buildKnowledge(safe.map((m) => m.text).join("\n"));

  await takeFromDailyLimit();
  const instruction = buildSystemInstruction(knowledge, replyLanguage(safe));
  const text = await askGemini(instruction, buildInput(safe), apiKey);
  return { reply: text.slice(0, MAX_REPLY_CHARS) };
};

export const ChatServices = { isEnabled, reply };
