import path from "path";
import dotenv from "dotenv";

dotenv.config();

interface EnvConfig {
  PORT: string;
  DB_URL: string;
  NODE_ENV: "production" | "development";
  BCRYPT_SALT_ROUND: string;
  JWT_ACCESS_SECRET: string;
  JWT_ACCESS_EXPIRES: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES: string;
  SUPER_ADMIN_EMAIL: string;
  SUPER_ADMIN_PASS: string;
  FRONTEND_URL: string;
  UPLOAD_DIR: string; // optional, resolved to an absolute path; defaults to ./uploads
  REVALIDATE_SECRET?: string; // optional, enables on-publish revalidation of the public site
  GEMINI_API_KEY?: string; // optional, the website chat assistant is off without it
  GEMINI_MODEL: string; // optional
  CHAT_DAILY_LIMIT: number; // optional, replies per day for the whole site; 0 turns the chat off
}

type OptionalEnvVariable =
  | "UPLOAD_DIR"
  | "REVALIDATE_SECRET"
  | "GEMINI_API_KEY"
  | "GEMINI_MODEL"
  | "CHAT_DAILY_LIMIT";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_CHAT_DAILY_LIMIT = 400;

// An empty or invalid value falls back to the default
const wholeNumber = (value: string | undefined, fallback: number) =>
  value && /^\d+$/.test(value.trim()) ? Number(value) : fallback;

const requiredEnvVariables: Exclude<keyof EnvConfig, OptionalEnvVariable>[] = [
  "PORT",
  "DB_URL",
  "NODE_ENV",
  "BCRYPT_SALT_ROUND",
  "JWT_ACCESS_SECRET",
  "JWT_ACCESS_EXPIRES",
  "JWT_REFRESH_SECRET",
  "JWT_REFRESH_EXPIRES",
  "SUPER_ADMIN_EMAIL",
  "SUPER_ADMIN_PASS",
  "FRONTEND_URL",
];

const loadEnvVariables = (): EnvConfig => {
  requiredEnvVariables.forEach((key) => {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable ${key}`);
    }
  });

  return {
    ...Object.fromEntries(requiredEnvVariables.map((key) => [key, process.env[key]])),
    UPLOAD_DIR: path.resolve(process.env.UPLOAD_DIR || "uploads"),
    REVALIDATE_SECRET: process.env.REVALIDATE_SECRET,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY?.trim(),
    GEMINI_MODEL: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    CHAT_DAILY_LIMIT: wholeNumber(process.env.CHAT_DAILY_LIMIT, DEFAULT_CHAT_DAILY_LIMIT),
  } as unknown as EnvConfig;
};

export const envVars = loadEnvVariables();
