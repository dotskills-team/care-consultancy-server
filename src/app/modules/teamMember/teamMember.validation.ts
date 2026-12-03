import { z } from "zod";
import { libraryImageField } from "../media/media.fields";

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  role: z.string().trim().min(2, "Role must be at least 2 characters").max(80),
  image: libraryImageField,
  order: z.number().int().min(0).max(10000),
  isPublished: z.boolean(),
};

export const createTeamMemberZodSchema = z.object(fields).partial().required({ name: true, role: true });

export const updateTeamMemberZodSchema = z.object(fields).partial();
