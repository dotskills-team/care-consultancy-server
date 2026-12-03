// Zod fields for content records that take a file from the media library.
import { z } from "zod";
import { Media } from "./media.model";

// The `image` of a record. A new upload arrives as a file instead; as a field it is either
// "" (remove the current image) or the URL of an image already in the library. Nothing
// else is accepted, so a client cannot store an arbitrary address.
export const libraryImageField = z
  .string()
  .max(300)
  .refine(
    async (url) => url === "" || !!(await Media.exists({ url, type: "image" })),
    "Choose an image from the media library, or upload one",
  );
