import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { saveWithImage } from "../media/media.attach";
import { ILeaderMessage } from "./leaderMessage.interface";
import { LeaderMessage } from "./leaderMessage.model";

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Message not found");

// The messages share the About page with the team, so they share its tag
const revalidate = () => revalidateFrontend(["team"]);

// ---- Public: published, non-deleted records only ----

const getPublishedLeaderMessages = async () =>
  // A short list, so it is not paginated
  LeaderMessage.find({ isDeleted: false, isPublished: true })
    .select("designation name message image order updatedAt")
    .sort({ order: 1, createdAt: 1 });

// ---- Admin ----

const getAllLeaderMessages = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(LeaderMessage.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(["designation", "name"])
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getLeaderMessageStats = async () => {
  const live = { isDeleted: false };
  const [total, published, missingImage] = await Promise.all([
    LeaderMessage.countDocuments(live),
    LeaderMessage.countDocuments({ ...live, isPublished: true }),
    LeaderMessage.countDocuments({ ...live, image: { $in: ["", null] } }),
  ]);
  return { total, published, draft: total - published, missingImage };
};

const getSingleLeaderMessage = async (id: string) => {
  const record = await LeaderMessage.findOne({ _id: id, isDeleted: false });
  if (!record) throw notFound();
  return record;
};

const createLeaderMessage = async (
  payload: Partial<ILeaderMessage>,
  userId: string,
  file?: Express.Multer.File,
) => {
  // Without a position, the new message goes to the end
  let order = payload.order;
  if (order === undefined) {
    const last = await LeaderMessage.findOne({ isDeleted: false }).sort({ order: -1 }).select("order");
    order = (last?.order ?? 0) + 1;
  }

  const label = payload.name || (payload.designation as string);
  const record = await saveWithImage(file, label, userId, (image) =>
    LeaderMessage.create({ ...payload, order, ...(image ? { image } : {}) }),
  );
  await revalidate();
  return record;
};

// A replaced image stays in the media library, where it can be deleted
const updateLeaderMessage = async (
  id: string,
  payload: Partial<ILeaderMessage>,
  userId: string,
  file?: Express.Multer.File,
) => {
  const existing = await getSingleLeaderMessage(id);
  const label = (payload.name ?? existing.name) || (payload.designation ?? existing.designation);
  const record = await saveWithImage(file, label, userId, async (image) => {
    const updated = await LeaderMessage.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { ...payload, ...(image ? { image } : {}) },
      { new: true, runValidators: true },
    );
    if (!updated) throw notFound();
    return updated;
  });
  await revalidate();
  return record;
};

const deleteLeaderMessage = async (id: string) => {
  const record = await LeaderMessage.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!record) throw notFound();
  await revalidate();
  return record;
};

export const LeaderMessageServices = {
  getPublishedLeaderMessages,
  getAllLeaderMessages,
  getLeaderMessageStats,
  getSingleLeaderMessage,
  createLeaderMessage,
  updateLeaderMessage,
  deleteLeaderMessage,
};
