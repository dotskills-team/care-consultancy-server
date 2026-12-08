import { z } from "zod";

// No slug: the model generates it, and Zod drops one if a client sends it
const fields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  emoji: z.string().trim().max(16),
  order: z.number().int().min(0).max(10000),
};

export const createContinentZodSchema = z.object(fields).partial().required({ name: true });
export const updateContinentZodSchema = z.object(fields).partial();
