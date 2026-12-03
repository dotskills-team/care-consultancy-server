import { z } from "zod";
import { libraryImageField } from "../media/media.fields";
import { ARTICLE_KINDS } from "./article.constants";

// No defaults here: the model supplies them, and updates must not reset omitted fields.
// There is no slug or readMinutes: the server works them out.
const fields = {
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(150),
  excerpt: z.string().trim().min(10, "Summary must be at least 10 characters").max(300),
  // Kept within the multipart field limit (see middlewares/upload.ts), even in Bangla
  content: z.string().trim().min(20, "Content must be at least 20 characters").max(15000),
  category: z.string().trim().max(40),
  icon: z.string().trim().max(40).regex(/^[A-Za-z0-9]*$/, "Choose an icon from the list"),
  image: libraryImageField,
  publishedAt: z.union([
    z.literal(""),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the YYYY-MM-DD format"),
  ]),
  order: z.number().int().min(0).max(10000),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
};

export const createArticleZodSchema = z
  .object({ ...fields, kind: z.enum(ARTICLE_KINDS) })
  .partial()
  .required({ kind: true, title: true, excerpt: true, content: true });

// `kind` cannot change; Zod drops it from updates
export const updateArticleZodSchema = z.object(fields).partial();
