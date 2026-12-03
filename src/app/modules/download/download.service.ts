import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { findLibraryDocument, saveWithDocument, StoredDocument } from "../media/media.attach";
import { DOWNLOAD_EXTENSIONS } from "./download.constants";
import { IDownload } from "./download.interface";
import { Download } from "./download.model";

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Download not found");

// Checked here for a readable message; the partial unique index is the real guarantee
const assertTitleAvailable = async (title?: string, excludeId?: string) => {
  if (!title) return;
  const same = await Download.findOne({
    title,
    isDeleted: false,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).collation({ locale: "en", strength: 2 });
  if (same) throw new AppError(httpStatus.CONFLICT, "A download with this title already exists");
};

// ---- Public: published, non-deleted records only ----

const getPublishedDownloads = async () =>
  Download.find({ isDeleted: false, isPublished: true })
    .select("title description fileUrl fileType fileSize order updatedAt")
    .sort({ order: 1, title: 1 });

// ---- Admin ----

const getAllDownloads = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Download.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(["title", "description"])
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getDownloadStats = async () => {
  const live = { isDeleted: false };
  const [total, published, pdf] = await Promise.all([
    Download.countDocuments(live),
    Download.countDocuments({ ...live, isPublished: true }),
    Download.countDocuments({ ...live, fileType: "PDF" }),
  ]);
  return { total, published, draft: total - published, pdf };
};

const getSingleDownload = async (id: string) => {
  const download = await Download.findOne({ _id: id, isDeleted: false });
  if (!download) throw notFound();
  return download;
};

// `libraryUrl` is an input only: the file fields are worked out from it
type DownloadPayload = Partial<IDownload> & { libraryUrl?: string };

const createDownload = async (
  { libraryUrl, ...payload }: DownloadPayload,
  userId: string,
  file?: Express.Multer.File,
) => {
  if (!file && !libraryUrl) {
    throw new AppError(httpStatus.BAD_REQUEST, "Attach a file or choose one from the media library");
  }
  await assertTitleAvailable(payload.title); // checked before anything is written to disk

  // Without a position, the new file goes to the end
  let order = payload.order;
  if (order === undefined) {
    const last = await Download.findOne({ isDeleted: false }).sort({ order: -1 }).select("order");
    order = (last?.order ?? 0) + 1;
  }

  const save = (document: StoredDocument) => Download.create({ ...payload, order, ...document });
  // A new upload wins over a library choice
  const download = file
    ? await saveWithDocument(file, DOWNLOAD_EXTENSIONS, payload.title as string, userId, save)
    : await save(await findLibraryDocument(libraryUrl as string, DOWNLOAD_EXTENSIONS));
  await revalidateFrontend(["resources"]);
  return download;
};

// A replaced file stays in the media library, where it can be deleted
const updateDownload = async (
  id: string,
  { libraryUrl, ...payload }: DownloadPayload,
  userId: string,
  file?: Express.Multer.File,
) => {
  const existing = await getSingleDownload(id);
  await assertTitleAvailable(payload.title, id);

  const save = async (document: Partial<IDownload> = {}) => {
    const updated = await Download.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { ...payload, ...document },
      { new: true, runValidators: true },
    );
    if (!updated) throw notFound();
    return updated;
  };

  const download = file
    ? await saveWithDocument(file, DOWNLOAD_EXTENSIONS, payload.title ?? existing.title, userId, save)
    : await save(libraryUrl ? await findLibraryDocument(libraryUrl, DOWNLOAD_EXTENSIONS) : {});
  await revalidateFrontend(["resources"]);
  return download;
};

const deleteDownload = async (id: string) => {
  const download = await Download.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!download) throw notFound();
  await revalidateFrontend(["resources"]);
  return download;
};

export const DownloadServices = {
  getPublishedDownloads,
  getAllDownloads,
  getDownloadStats,
  getSingleDownload,
  createDownload,
  updateDownload,
  deleteDownload,
};
