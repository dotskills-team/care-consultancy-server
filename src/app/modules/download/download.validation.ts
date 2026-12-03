import { z } from "zod";

// The file arrives as a multipart upload, or `libraryUrl` names a document already in the
// media library (the service checks it). Zod drops the stored file fields if sent.
// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  libraryUrl: z.string().min(1).max(300),
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(120),
  description: z.string().trim().max(200),
  order: z.number().int().min(0).max(10000),
  isPublished: z.boolean(),
};

export const createDownloadZodSchema = z.object(fields).partial().required({ title: true });

export const updateDownloadZodSchema = z.object(fields).partial();
