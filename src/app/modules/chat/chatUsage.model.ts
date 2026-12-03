import { model, Schema } from "mongoose";
import { IChatUsage } from "./chat.interface";

// Only a count per day, for the site-wide limit. No messages or visitor details.
const chatUsageSchema = new Schema<IChatUsage>(
  {
    day: { type: String, required: true, unique: true },
    count: { type: Number, default: 0 },
  },
  { versionKey: false },
);

export const ChatUsage = model<IChatUsage>("ChatUsage", chatUsageSchema);
