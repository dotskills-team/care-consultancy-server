import { z } from "zod";
import { CHAT_ROLES, MAX_MESSAGES, MAX_REPLY_CHARS, MAX_USER_CHARS } from "./chat.constants";

const message = z
  .object({
    role: z.enum(CHAT_ROLES),
    text: z.string().trim().min(1, "Write a message first").max(MAX_REPLY_CHARS),
  })
  .refine((m) => m.role !== "user" || m.text.length <= MAX_USER_CHARS, {
    message: `Keep your message under ${MAX_USER_CHARS} characters`,
    path: ["text"],
  });

// The browser keeps the conversation and sends it each time; nothing is stored here.
// So the assistant turns cannot be trusted any more than the user's.
export const chatZodSchema = z.object({
  messages: z
    .array(message)
    .min(1)
    .max(MAX_MESSAGES)
    .refine((list) => list[list.length - 1]?.role === "user", "The last message must be yours"),
});
