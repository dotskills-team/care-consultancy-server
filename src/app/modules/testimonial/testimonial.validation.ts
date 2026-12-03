import { z } from "zod";
import { libraryImageField } from "../media/media.fields";

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  course: z.string().trim().min(2, "Course must be at least 2 characters").max(120),
  quote: z.string().trim().min(10, "Quote must be at least 10 characters").max(500),
  image: libraryImageField,
  order: z.number().int().min(0).max(10000),
  isPublished: z.boolean(),
};

export const createTestimonialZodSchema = z
  .object(fields)
  .partial()
  .required({ name: true, course: true, quote: true });

export const updateTestimonialZodSchema = z.object(fields).partial();
