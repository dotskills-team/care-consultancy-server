import { IChatMessage } from "./chat.interface";

// The model alone tends to mix up the reply language, so it is worked out here and told
// to the model. English gets English; Bangla and Banglish both get Bangla script.
export type ReplyLanguage = "English" | "Bangla";

const BANGLA_SCRIPT = /[ঀ-৿]/;

// Common Banglish words that are not also common English words
const BANGLISH_WORDS = new Set(
  (
    "ami amar amake amra amader apni apnar apnake apnara apnader tumi tomar tomake " +
    "ki kivabe kibhabe kemne kemon keno kothay kokhon koto konta kon konti " +
    "korbo korte kore koro korun korbe korben korchi korsi korechi " +
    "chai chaile chacchi ache achhe asey nei nai hobe hoy hoyeche " +
    "lagbe lage dorkar jonno jonne theke porte porbo porashona porasona " +
    "jabo jabe jete bolo bolen bolun janan janaben jante dao den diben " +
    "bhalo valo kisu kichu sathe niye gulo"
  ).split(" "),
);

// Words that show a message is written in English
const ENGLISH_WORDS = new Set(
  (
    "the is are am do does did can could would should will what which where when why how " +
    "you your my i we they it there any about with from and or of for want need please " +
    "help tell show give choose have has hello thanks thank"
  ).split(" "),
);

const detect = (text: string): ReplyLanguage | null => {
  if (BANGLA_SCRIPT.test(text)) return "Bangla";
  const words = text.toLowerCase().split(/[^a-z]+/);
  // Banglish often borrows English words, so one Banglish word decides
  if (words.some((word) => BANGLISH_WORDS.has(word))) return "Bangla";
  if (words.some((word) => ENGLISH_WORDS.has(word))) return "English";
  return null;
};

// A message too short to tell (such as "ok" or "UK") keeps the language of the visitor's
// earlier ones. Null when none of them shows it; the model then decides.
export const replyLanguage = (messages: IChatMessage[]) => {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role !== "user") continue;
    const language = detect(messages[i].text);
    if (language) return language;
  }
  return null;
};
