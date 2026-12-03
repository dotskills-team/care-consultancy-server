import path from "path";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { IMAGE_EXTENSIONS } from "./media.constants";
import { Media } from "./media.model";
import { MediaServices } from "./media.service";

// For content records that carry their own image. Stores the upload in the media library,
// then runs `save` with its path. If saving fails the new image is removed again.
// Without a file, `save` just runs.
export const saveWithImage = async <T>(
  file: Express.Multer.File | undefined,
  alt: string,
  userId: string,
  save: (imagePath?: string) => Promise<T>,
): Promise<T> => {
  if (!file) return save();

  // The media library also takes documents, which a record's image must not be
  if (!IMAGE_EXTENSIONS.includes(path.extname(file.originalname).toLowerCase())) {
    throw new AppError(httpStatus.BAD_REQUEST, "The image must be a JPG, PNG, WebP or GIF file");
  }

  const [media] = await MediaServices.uploadMedia([file], { alt: alt.slice(0, 200) }, userId);
  try {
    return await save(media.url);
  } catch (error) {
    await MediaServices.deleteMedia(String(media._id)).catch(() => undefined);
    throw error;
  }
};

export interface StoredDocument {
  fileUrl: string;
  fileType: string;
  fileSize: number;
}

// A document picked from the library instead of uploaded. The file details come from the
// library record, never from the client.
export const findLibraryDocument = async (url: string, allowed: string[]): Promise<StoredDocument> => {
  const media = await Media.findOne({ url, type: "document" });
  const extension = path.extname(url).toLowerCase();
  if (!media || !allowed.includes(extension)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Choose a library document of one of these types: ${allowed.join(", ")}`,
    );
  }
  return { fileUrl: media.url, fileType: extension.slice(1).toUpperCase(), fileSize: media.size };
};

// The same for records that carry a document, limited to the `allowed` extensions
export const saveWithDocument = async <T>(
  file: Express.Multer.File,
  allowed: string[],
  alt: string,
  userId: string,
  save: (document: StoredDocument) => Promise<T>,
): Promise<T> => {
  const extension = path.extname(file.originalname).toLowerCase();
  if (!allowed.includes(extension)) {
    throw new AppError(httpStatus.BAD_REQUEST, `The file must be one of: ${allowed.join(", ")}`);
  }

  const [media] = await MediaServices.uploadMedia([file], { alt: alt.slice(0, 200) }, userId);
  try {
    return await save({
      fileUrl: media.url,
      fileType: extension.slice(1).toUpperCase(),
      fileSize: media.size,
    });
  } catch (error) {
    await MediaServices.deleteMedia(String(media._id)).catch(() => undefined);
    throw error;
  }
};
