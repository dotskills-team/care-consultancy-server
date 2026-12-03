import { CHAT_ROLES } from "./chat.constants";

export interface IChatMessage {
  role: (typeof CHAT_ROLES)[number];
  text: string;
}

export interface IChatUsage {
  day: string; // "YYYY-MM-DD" in Pacific time
  count: number;
}
