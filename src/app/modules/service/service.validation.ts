import { z } from "zod";
import { SERVICE_PROVIDERS } from "./service.constants";

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(100),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(300),
  deliveredBy: z.enum(SERVICE_PROVIDERS),
  icon: z.string().trim().max(16),
  // An icon name, not markup. The site shows a plain circle for a name it does not know.
  homeIcon: z.string().trim().max(40).regex(/^[A-Za-z0-9]*$/, "Choose an icon from the list"),
  order: z.number().int().min(0).max(10000),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
};

export const createServiceZodSchema = z
  .object(fields)
  .partial()
  .required({ title: true, description: true, deliveredBy: true });

export const updateServiceZodSchema = z.object(fields).partial();
