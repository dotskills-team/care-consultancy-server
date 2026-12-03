import { z } from "zod";

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  question: z.string().trim().min(5, "Question must be at least 5 characters").max(200),
  answer: z.string().trim().min(10, "Answer must be at least 10 characters").max(1500),
  order: z.number().int().min(0).max(10000),
  isPublished: z.boolean(),
};

export const createFaqZodSchema = z.object(fields).partial().required({ question: true, answer: true });

export const updateFaqZodSchema = z.object(fields).partial();
