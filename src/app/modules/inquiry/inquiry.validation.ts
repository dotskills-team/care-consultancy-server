import { z } from "zod";
import { INQUIRY_STATUSES } from "./inquiry.constants";

const text = (max: number) => z.string().trim().max(max).default("");

// The public form. Zod drops unknown keys, so a visitor cannot set status, assignee or notes.
export const createInquiryZodSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z
    .string()
    .trim()
    .max(25)
    .regex(/^\+?[\d\s()-]+$/, "Enter a valid phone number")
    .refine((v) => v.replace(/\D/g, "").length >= 7, "Enter a valid phone number"),
  email: z.union([z.literal(""), z.string().trim().max(120).email("Enter a valid email address")]).default(""),
  countries: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  level: text(50),
  subject: text(120),
  education: text(50),
  english: text(50),
  intake: text(50),
  message: text(2000),
  source: text(200),
  consent: z.literal(true, { errorMap: () => ({ message: "Please agree to be contacted" }) }),
  // Honeypot: hidden on the form, so only bots fill it in
  website: text(200),
});

export const updateStatusZodSchema = z.object({ status: z.enum(INQUIRY_STATUSES) });

export const assignInquiryZodSchema = z.object({
  assignedTo: z.string().regex(/^[a-f\d]{24}$/i, "Select a counsellor").nullable(),
});

export const addNoteZodSchema = z.object({
  text: z.string().trim().min(1, "Write a note first").max(2000),
});
