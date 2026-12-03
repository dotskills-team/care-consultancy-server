export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB per file
export const MAX_FILES_PER_UPLOAD = 10;

// Decompression-bomb guard. For animated images this counts the pixels of all frames.
export const MAX_IMAGE_PIXELS = 40_000_000;

export const IMAGE_MAX_WIDTH = 2000;
export const THUMBNAIL_WIDTH = 400;

// Judged by the decoded content, not by the file name. SVG is left out on purpose:
// it can carry scripts and uploads are served from the API origin.
export const ALLOWED_IMAGE_FORMATS = ["jpeg", "png", "webp", "gif"];
export const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

const PDF_SIGNATURE = Buffer.from("%PDF-");
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // docx, xlsx, pptx
const OLE_SIGNATURE = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]); // doc, xls, ppt

// A document must have a listed extension and start with the matching signature.
// The stored MIME type comes from here, never from the client.
export const DOCUMENT_TYPES: Record<string, { mimeType: string; signature: Buffer }> = {
  ".pdf": { mimeType: "application/pdf", signature: PDF_SIGNATURE },
  ".doc": { mimeType: "application/msword", signature: OLE_SIGNATURE },
  ".docx": {
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    signature: ZIP_SIGNATURE,
  },
  ".xls": { mimeType: "application/vnd.ms-excel", signature: OLE_SIGNATURE },
  ".xlsx": {
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    signature: ZIP_SIGNATURE,
  },
  ".ppt": { mimeType: "application/vnd.ms-powerpoint", signature: OLE_SIGNATURE },
  ".pptx": {
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    signature: ZIP_SIGNATURE,
  },
};

// Public URL prefix under which the upload directory is served (see app.ts)
export const UPLOAD_URL_PREFIX = "/uploads";

export const mediaSearchableFields = ["originalName", "alt"];
