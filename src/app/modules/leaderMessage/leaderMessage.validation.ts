import { z } from "zod";
import { libraryImageField } from "../media/media.fields";

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  designation: z.string().trim().min(2, "Designation must be at least 2 characters").max(80),
  name: z.string().trim().max(80),
  message: z.string().trim().min(20, "Message must be at least 20 characters").max(3000),
  image: libraryImageField,
  order: z.number().int().min(0).max(10000),
  isPublished: z.boolean(),
};

export const createLeaderMessageZodSchema = z
  .object(fields)
  .partial()
  .required({ designation: true, message: true });

export const updateLeaderMessageZodSchema = z.object(fields).partial();
