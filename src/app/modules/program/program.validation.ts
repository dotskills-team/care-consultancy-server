import { z } from "zod";
import { IMPORT_MAX_CHARS, PROGRAM_KINDS } from "./program.constants";

const text = (max: number) => z.string().trim().max(max);
const unique = <T>(values: T[]) => [...new Set(values)];

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  description: text(200),
  subjects: z.array(text(60).min(1)).max(20).transform(unique),
  icon: text(16),
  order: z.number().int().min(0).max(10000),
  isPublished: z.boolean(),
};

export const createProgramZodSchema = z
  .object({ ...fields, kind: z.enum(PROGRAM_KINDS) })
  .partial()
  .required({ kind: true, name: true });

// No kind: it cannot change, and Zod drops it if a client sends it
export const updateProgramZodSchema = z.object(fields).partial();

export const importProgramsZodSchema = z.object({
  csv: z.string().min(1, "The file is empty").max(IMPORT_MAX_CHARS, "The file is too large"),
  // Writing has to be asked for
  dryRun: z.boolean().default(true),
});
