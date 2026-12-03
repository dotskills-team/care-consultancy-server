import path from "path";
import sharp from "sharp";
import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { createStorageKey, removeFiles, saveFile } from "../../utils/fileStorage";
import {
  ALLOWED_IMAGE_FORMATS,
  DOCUMENT_TYPES,
  IMAGE_EXTENSIONS,
  IMAGE_MAX_WIDTH,
  MAX_IMAGE_PIXELS,
  THUMBNAIL_WIDTH,
} from "./media.constants";
import { IMedia } from "./media.interface";

export type StoredFile = Omit<IMedia, "_id" | "alt" | "uploadedBy">;

// Multer reads multipart file names as latin1; turn UTF-8 names (e.g. Bangla) back.
const decodeFileName = (name: string) =>
  // eslint-disable-next-line no-control-regex
  /^[\x00-\xff]*$/.test(name) ? Buffer.from(name, "latin1").toString("utf8") : name;

const invalidFile = (name: string, reason: string) =>
  new AppError(httpStatus.BAD_REQUEST, `${name}: ${reason}`);

// Re-encodes to WebP, which also drops EXIF data (such as GPS position) and anything
// else hidden in the original file. The original is not kept.
const storeImage = async (buffer: Buffer, originalName: string): Promise<StoredFile> => {
  let main: { data: Buffer; info: sharp.OutputInfo };
  let thumbnail: Buffer;
  let frames = 1;

  try {
    const options = { limitInputPixels: MAX_IMAGE_PIXELS };
    const metadata = await sharp(buffer, options).metadata();
    if (!metadata.format || !ALLOWED_IMAGE_FORMATS.includes(metadata.format)) {
      throw invalidFile(originalName, "unsupported image format");
    }
    frames = metadata.pages ?? 1;
    const animated = frames > 1;

    // rotate() applies the EXIF orientation; it is not supported for animations
    const source = () => {
      const image = sharp(buffer, { ...options, animated });
      return animated ? image : image.rotate();
    };

    main = await source()
      .resize({ width: IMAGE_MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });

    // The thumbnail is always a still of the first frame
    thumbnail = await sharp(buffer, options)
      .rotate()
      .resize({ width: THUMBNAIL_WIDTH, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer();
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw invalidFile(originalName, "not a valid image, or its dimensions are too large");
  }

  const key = createStorageKey();
  const url = await saveFile(`${key}.webp`, main.data);
  let thumbnailUrl: string;
  try {
    thumbnailUrl = await saveFile(`${key}-thumb.webp`, thumbnail);
  } catch (error) {
    await removeFiles([url]);
    throw error;
  }

  return {
    type: "image",
    originalName,
    mimeType: "image/webp",
    size: main.info.size,
    url,
    thumbnailUrl,
    width: main.info.width,
    // For animations sharp reports the height of all frames stacked
    height: frames > 1 ? Math.round(main.info.height / frames) : main.info.height,
  };
};

const storeDocument = async (
  buffer: Buffer,
  originalName: string,
  extension: string,
): Promise<StoredFile> => {
  const { mimeType, signature } = DOCUMENT_TYPES[extension];
  if (!buffer.subarray(0, signature.length).equals(signature)) {
    throw invalidFile(originalName, `file content does not match the ${extension} extension`);
  }

  const url = await saveFile(`${createStorageKey()}${extension}`, buffer);
  return { type: "document", originalName, mimeType, size: buffer.length, url };
};

export const processAndStore = async (file: Express.Multer.File): Promise<StoredFile> => {
  const originalName = decodeFileName(file.originalname);
  const extension = path.extname(originalName).toLowerCase();

  if (IMAGE_EXTENSIONS.includes(extension)) {
    return storeImage(file.buffer, originalName);
  }
  if (Object.prototype.hasOwnProperty.call(DOCUMENT_TYPES, extension)) {
    return storeDocument(file.buffer, originalName, extension);
  }
  throw invalidFile(originalName, "file type is not allowed");
};
