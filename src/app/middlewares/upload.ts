import multer from "multer";
import { MAX_FILE_SIZE, MAX_FILES_PER_UPLOAD } from "../modules/media/media.constants";

// Files stay in memory until they are validated, so a rejected request leaves nothing
// on disk. Content checks happen in media.processor.ts. Mount only after checkAuth.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES_PER_UPLOAD,
    fields: 5,
    // Room for a content record sent as JSON in "data" (Bangla text is 3 bytes a letter)
    fieldSize: 64 * 1024,
  },
});
