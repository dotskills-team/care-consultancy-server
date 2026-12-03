import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { saveWithImage } from "../media/media.attach";
import { ITeamMember } from "./teamMember.interface";
import { TeamMember } from "./teamMember.model";

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Team member not found");

// ---- Public: published, non-deleted records only ----

const getPublishedTeamMembers = async () =>
  // A short list, so it is not paginated
  TeamMember.find({ isDeleted: false, isPublished: true })
    .select("name role image order updatedAt")
    .sort({ order: 1, createdAt: 1 });

// ---- Admin ----

const getAllTeamMembers = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(TeamMember.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(["name", "role"])
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getTeamMemberStats = async () => {
  const live = { isDeleted: false };
  const [total, published, missingImage] = await Promise.all([
    TeamMember.countDocuments(live),
    TeamMember.countDocuments({ ...live, isPublished: true }),
    TeamMember.countDocuments({ ...live, image: { $in: ["", null] } }),
  ]);
  return { total, published, draft: total - published, missingImage };
};

const getSingleTeamMember = async (id: string) => {
  const member = await TeamMember.findOne({ _id: id, isDeleted: false });
  if (!member) throw notFound();
  return member;
};

const createTeamMember = async (
  payload: Partial<ITeamMember>,
  userId: string,
  file?: Express.Multer.File,
) => {
  // Without a position, the new member goes to the end
  let order = payload.order;
  if (order === undefined) {
    const last = await TeamMember.findOne({ isDeleted: false }).sort({ order: -1 }).select("order");
    order = (last?.order ?? 0) + 1;
  }

  const member = await saveWithImage(file, payload.name as string, userId, (image) =>
    TeamMember.create({ ...payload, order, ...(image ? { image } : {}) }),
  );
  await revalidateFrontend(["team"]);
  return member;
};

// A replaced image stays in the media library, where it can be deleted
const updateTeamMember = async (
  id: string,
  payload: Partial<ITeamMember>,
  userId: string,
  file?: Express.Multer.File,
) => {
  const existing = await getSingleTeamMember(id);
  const member = await saveWithImage(file, payload.name ?? existing.name, userId, async (image) => {
    const updated = await TeamMember.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { ...payload, ...(image ? { image } : {}) },
      { new: true, runValidators: true },
    );
    if (!updated) throw notFound();
    return updated;
  });
  await revalidateFrontend(["team"]);
  return member;
};

const deleteTeamMember = async (id: string) => {
  const member = await TeamMember.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!member) throw notFound();
  await revalidateFrontend(["team"]);
  return member;
};

export const TeamMemberServices = {
  getPublishedTeamMembers,
  getAllTeamMembers,
  getTeamMemberStats,
  getSingleTeamMember,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
};
