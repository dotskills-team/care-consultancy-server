import { z } from "zod";
import { libraryImageField } from "../media/media.fields";

const text = (max: number) => z.string().trim().max(max);

// No defaults here: the model supplies them, and updates must not reset omitted fields.
// There is no slug: the model generates it, and Zod drops one if a client sends it.
const fields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  code: z.string().trim().toLowerCase().regex(/^[a-z]{2}$/, "Code must be a 2-letter country code"),
  // A continent slug; the service checks that the continent exists
  continent: z.string().trim().min(1, "Choose a continent").max(80),
  intro: z.string().trim().min(10, "Intro must be at least 10 characters").max(2000),
  image: libraryImageField,
  tuition: text(1000),
  visa: text(1000),
  workRules: text(1000),
  intakes: z.array(text(100).min(1)).max(12),
  highlights: z.array(text(200).min(1)).max(10),
  order: z.number().int().min(0).max(10000),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
};

export const createCountryZodSchema = z
  .object(fields)
  .partial()
  .required({ name: true, code: true, continent: true, intro: true });

export const updateCountryZodSchema = z.object(fields).partial();
