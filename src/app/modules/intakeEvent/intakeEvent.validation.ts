import { z } from "zod";

// Rejects impossible days such as 2027-02-30, which Date would roll over
const isRealDay = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

export const dayField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the YYYY-MM-DD format")
  .refine(isRealDay, "Not a real date");

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(80),
  countries: z
    .array(z.string().regex(/^[a-f\d]{24}$/i, "Invalid country"))
    .min(1, "Choose at least one country")
    .max(30),
  opensAt: z.union([z.literal(""), dayField]),
  deadline: dayField,
  isPublished: z.boolean(),
};

export const createIntakeEventZodSchema = z
  .object(fields)
  .partial()
  .required({ title: true, countries: true, deadline: true });

export const updateIntakeEventZodSchema = z.object(fields).partial();
