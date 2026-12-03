import { z } from "zod";
import { optionalWebLink } from "../../utils/webLink";
import { dayField } from "../intakeEvent/intakeEvent.validation";
import { STUDY_LEVELS } from "../university/university.constants";

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  country: z.string().regex(/^[a-f\d]{24}$/i, "Invalid country"),
  levels: z
    .array(z.enum(STUDY_LEVELS))
    .min(1, "Choose at least one study level")
    .max(STUDY_LEVELS.length),
  amount: z.string().trim().min(2, "Amount must be at least 2 characters").max(60),
  provider: z.string().trim().max(120),
  deadline: z.union([z.literal(""), dayField]),
  link: optionalWebLink,
  order: z.number().int().min(0).max(10000),
  isPublished: z.boolean(),
};

export const createScholarshipZodSchema = z
  .object(fields)
  .partial()
  .required({ name: true, country: true, levels: true, amount: true });

export const updateScholarshipZodSchema = z.object(fields).partial();
