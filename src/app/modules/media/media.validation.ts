import { z } from "zod";

const alt = z.string().trim().max(200, "Alt text must be at most 200 characters");

// Text fields sent next to the files. `alt` is applied to every file in the request.
export const uploadMediaZodSchema = z.object({
  alt: alt.optional(),
});

export const updateMediaZodSchema = z.object({
  alt,
});
