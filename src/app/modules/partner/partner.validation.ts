import { z } from "zod";
import { optionalWebLink } from "../../utils/webLink";
import { libraryImageField } from "../media/media.fields";

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  image: libraryImageField,
  website: optionalWebLink,
  order: z.number().int().min(0).max(10000),
  isPublished: z.boolean(),
};

export const createPartnerZodSchema = z.object(fields).partial().required({ name: true });

export const updatePartnerZodSchema = z.object(fields).partial();
