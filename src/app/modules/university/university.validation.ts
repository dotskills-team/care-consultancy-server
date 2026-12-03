import { z } from "zod";
import { libraryImageField } from "../media/media.fields";
import { IMPORT_MAX_CHARS, INTAKE_MONTHS, STUDY_LEVELS, UNIVERSITY_TYPES } from "./university.constants";

const text = (max: number) => z.string().trim().max(max);

// Rendered as a link on the public site, so only http(s) is allowed (no "javascript:")
const website = z.union([
  z.literal(""),
  z.string().trim().max(300).url("Enter a full web address").regex(/^https?:\/\//i, "Must start with http:// or https://"),
]);

const unique = <T>(values: T[]) => [...new Set(values)];

// No defaults here: the model supplies them, and updates must not reset omitted fields.
// There is no slug: the model generates it, and Zod drops one if a client sends it.
const fields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(150),
  country: z.string().regex(/^[a-f\d]{24}$/i, "Select a country"),
  city: z.string().trim().min(2, "City must be at least 2 characters").max(80),
  type: z.enum(UNIVERSITY_TYPES),
  intro: text(3000),
  website,
  image: libraryImageField,
  levels: z.array(z.enum(STUDY_LEVELS)).max(STUDY_LEVELS.length).transform(unique),
  subjects: z.array(text(80).min(1)).max(30),
  ielts: z.number().min(0).max(9).multipleOf(0.5, "IELTS bands go in steps of 0.5").nullable(),
  tuitionFee: z.number().int().min(0).max(1_000_000).nullable(),
  feeNote: text(300),
  intakes: z.array(z.enum(INTAKE_MONTHS)).max(INTAKE_MONTHS.length).transform(unique),
  order: z.number().int().min(0).max(10000),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
};

export const createUniversityZodSchema = z
  .object(fields)
  .partial()
  .required({ name: true, country: true, city: true, type: true });

export const updateUniversityZodSchema = z.object(fields).partial();

export const importUniversitiesZodSchema = z.object({
  csv: z.string().min(1, "The file is empty").max(IMPORT_MAX_CHARS, "The file is too large"),
  // Writing has to be asked for
  dryRun: z.boolean().default(true),
});
