import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { removeFiles } from "../../utils/fileStorage";
import { mediaSearchableFields } from "./media.constants";
import { Media } from "./media.model";
import { processAndStore, StoredFile } from "./media.processor";
import { findMediaUsage, getUsedUrls } from "./media.usage";

const uploaderPopulate = { path: "uploadedBy", select: "name email" };

// All or nothing: if any file is rejected or the insert fails, everything that this
// request wrote is removed again.
const uploadMedia = async (
  files: Express.Multer.File[],
  payload: { alt?: string },
  userId: string,
) => {
  if (!files.length) {
    throw new AppError(httpStatus.BAD_REQUEST, "No file received. Send files in the 'files' field");
  }

  const stored: StoredFile[] = [];
  try {
    // One at a time to keep memory use of image processing low
    for (const file of files) {
      stored.push(await processAndStore(file));
    }
    return await Media.insertMany(
      stored.map((item) => ({ ...item, alt: payload.alt, uploadedBy: userId })),
    );
  } catch (error) {
    // insertMany can leave part of the batch behind
    if (stored.length) {
      await Media.deleteMany({ url: { $in: stored.map((item) => item.url) } }).catch(() => undefined);
      await removeFiles(stored.flatMap((item) => [item.url, item.thumbnailUrl]));
    }
    throw error;
  }
};

const getAllMedia = async (query: Record<string, string>) => {
  const qb = new QueryBuilder(Media.find().populate(uploaderPopulate), query)
    .filter()
    .search(mediaSearchableFields)
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getMediaStats = async () => {
  const usedUrls = await getUsedUrls();
  const [total, images, unused, sizes] = await Promise.all([
    Media.countDocuments(),
    Media.countDocuments({ type: "image" }),
    Media.countDocuments({ url: { $nin: usedUrls } }),
    Media.aggregate<{ totalSize: number }>([{ $group: { _id: null, totalSize: { $sum: "$size" } } }]),
  ]);
  // totalSize leaves out thumbnails
  return { total, images, documents: total - images, unused, totalSize: sizes[0]?.totalSize ?? 0 };
};

// Also says where the file is used
const getSingleMedia = async (id: string) => {
  const media = await Media.findById(id).populate(uploaderPopulate);
  if (!media) throw new AppError(httpStatus.NOT_FOUND, "Media not found");
  return { ...media.toObject(), usage: await findMediaUsage(media.url) };
};

const updateMedia = async (id: string, payload: { alt: string }) => {
  const media = await Media.findByIdAndUpdate(
    id,
    { alt: payload.alt },
    { new: true, runValidators: true },
  );
  if (!media) throw new AppError(httpStatus.NOT_FOUND, "Media not found");
  return media;
};

// Hard delete: the record and its files are removed. Refused while content still uses
// the file (see media.usage.ts).
const deleteMedia = async (id: string) => {
  const existing = await Media.findById(id);
  if (!existing) throw new AppError(httpStatus.NOT_FOUND, "Media not found");

  const usage = await findMediaUsage(existing.url);
  if (usage.length) {
    const places = usage.slice(0, 3).map((u) => `${u.type} "${u.name}"`);
    const more = usage.length > 3 ? ` and ${usage.length - 3} more` : "";
    throw new AppError(
      httpStatus.CONFLICT,
      `This file is in use by ${places.join(", ")}${more}. Replace or remove it there first.`,
    );
  }

  const media = await Media.findByIdAndDelete(id);
  if (!media) throw new AppError(httpStatus.NOT_FOUND, "Media not found");
  await removeFiles([media.url, media.thumbnailUrl]);
  return media;
};

export const MediaServices = {
  uploadMedia,
  getAllMedia,
  getMediaStats,
  getSingleMedia,
  updateMedia,
  deleteMedia,
};
