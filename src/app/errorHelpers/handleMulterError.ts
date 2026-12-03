import { MulterError } from "multer";
import { TGenericErrorResponse } from "../interfaces/error.types";
import { MAX_FILE_SIZE, MAX_FILES_PER_UPLOAD } from "../modules/media/media.constants";

export const handleMulterError = (err: MulterError): TGenericErrorResponse => {
  const messages: Partial<Record<MulterError["code"], string>> = {
    LIMIT_FILE_SIZE: `Each file must be at most ${MAX_FILE_SIZE / (1024 * 1024)} MB`,
    LIMIT_FILE_COUNT: `You can upload at most ${MAX_FILES_PER_UPLOAD} files at once`,
    LIMIT_UNEXPECTED_FILE: "Unexpected file field, or too many files",
  };
  const message = messages[err.code] ?? err.message;

  return {
    statusCode: err.code === "LIMIT_FILE_SIZE" ? 413 : 400,
    message,
    errorSources: [{ path: err.field ?? "files", message }],
  };
};
