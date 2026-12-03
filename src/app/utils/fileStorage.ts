/* eslint-disable no-console */
import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { envVars } from "../config/env";
import { UPLOAD_URL_PREFIX } from "../modules/media/media.constants";

// Files live on the server's disk under UPLOAD_DIR/<year>/<month>/. Names are generated
// here, so nothing from the client ever becomes part of a path.
export const createStorageKey = () => {
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${now.getUTCFullYear()}/${month}/${randomUUID()}`;
};

// Maps a public URL back to a disk path, refusing anything outside the upload directory.
const toDiskPath = (url: string) => {
  const relative = url.slice(UPLOAD_URL_PREFIX.length + 1);
  const filePath = path.resolve(envVars.UPLOAD_DIR, relative);
  if (!url.startsWith(`${UPLOAD_URL_PREFIX}/`) || !filePath.startsWith(envVars.UPLOAD_DIR + path.sep)) {
    throw new Error(`Invalid upload url: ${url}`);
  }
  return filePath;
};

// Writes `buffer` as <key><suffix> and returns its public URL.
export const saveFile = async (fileName: string, buffer: Buffer) => {
  const url = `${UPLOAD_URL_PREFIX}/${fileName}`;
  const filePath = toDiskPath(url);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, buffer, { flag: "wx" });
  return url;
};

// Best effort: a missing file is fine, other failures are logged and never thrown.
export const removeFiles = async (urls: (string | undefined)[]) => {
  await Promise.all(
    urls.map(async (url) => {
      if (!url) return;
      try {
        await fs.rm(toDiskPath(url), { force: true });
      } catch (error) {
        console.error(`Failed to remove uploaded file ${url}`, error);
      }
    }),
  );
};
