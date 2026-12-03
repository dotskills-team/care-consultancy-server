import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { saveWithImage } from "../media/media.attach";
import { IPartner } from "./partner.interface";
import { Partner } from "./partner.model";

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Partner not found");

// ---- Public: published, non-deleted records only ----

const getPublishedPartners = async () =>
  // A short list, so it is not paginated
  Partner.find({ isDeleted: false, isPublished: true })
    .select("name image website order updatedAt")
    .sort({ order: 1, createdAt: 1 });

// ---- Admin ----

const getAllPartners = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Partner.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(["name", "website"])
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getPartnerStats = async () => {
  const live = { isDeleted: false };
  const [total, published, missingImage] = await Promise.all([
    Partner.countDocuments(live),
    Partner.countDocuments({ ...live, isPublished: true }),
    Partner.countDocuments({ ...live, image: { $in: ["", null] } }),
  ]);
  return { total, published, draft: total - published, missingImage };
};

const getSinglePartner = async (id: string) => {
  const partner = await Partner.findOne({ _id: id, isDeleted: false });
  if (!partner) throw notFound();
  return partner;
};

const createPartner = async (
  payload: Partial<IPartner>,
  userId: string,
  file?: Express.Multer.File,
) => {
  // Without a position, the new partner goes to the end
  let order = payload.order;
  if (order === undefined) {
    const last = await Partner.findOne({ isDeleted: false }).sort({ order: -1 }).select("order");
    order = (last?.order ?? 0) + 1;
  }

  const partner = await saveWithImage(file, payload.name as string, userId, (image) =>
    Partner.create({ ...payload, order, ...(image ? { image } : {}) }),
  );
  await revalidateFrontend(["partners"]);
  return partner;
};

// A replaced image stays in the media library, where it can be deleted
const updatePartner = async (
  id: string,
  payload: Partial<IPartner>,
  userId: string,
  file?: Express.Multer.File,
) => {
  const existing = await getSinglePartner(id);
  const partner = await saveWithImage(file, payload.name ?? existing.name, userId, async (image) => {
    const updated = await Partner.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { ...payload, ...(image ? { image } : {}) },
      { new: true, runValidators: true },
    );
    if (!updated) throw notFound();
    return updated;
  });
  await revalidateFrontend(["partners"]);
  return partner;
};

const deletePartner = async (id: string) => {
  const partner = await Partner.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!partner) throw notFound();
  await revalidateFrontend(["partners"]);
  return partner;
};

export const PartnerServices = {
  getPublishedPartners,
  getAllPartners,
  getPartnerStats,
  getSinglePartner,
  createPartner,
  updatePartner,
  deletePartner,
};
