import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { PUBLIC_SERVICE_PROJECTION, serviceSearchableFields } from "./service.constants";
import { IService } from "./service.interface";
import { Service } from "./service.model";

// Checked here for a readable message; the partial unique index is the real guarantee
const assertTitleAvailable = async (title?: string, excludeId?: string) => {
  if (!title) return;
  const sameTitle = await Service.findOne({
    title,
    isDeleted: false,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).collation({ locale: "en", strength: 2 });
  if (sameTitle) throw new AppError(httpStatus.CONFLICT, "A service with this title already exists");
};

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Service not found");

// ---- Public: published, non-deleted records only ----

const getPublishedServices = async () =>
  // A short list, so it is not paginated. The home page picks out the featured ones.
  Service.find({ isDeleted: false, isPublished: true })
    .select(PUBLIC_SERVICE_PROJECTION)
    .sort({ order: 1, title: 1 });

// ---- Admin ----

const getAllServices = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Service.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(serviceSearchableFields)
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getServiceStats = async () => {
  const live = { isDeleted: false };
  const [total, published, care, partner, featured] = await Promise.all([
    Service.countDocuments(live),
    Service.countDocuments({ ...live, isPublished: true }),
    Service.countDocuments({ ...live, deliveredBy: "CARE" }),
    Service.countDocuments({ ...live, deliveredBy: "Partner" }),
    // Only published services can actually show on the home page
    Service.countDocuments({ ...live, isPublished: true, isFeatured: true }),
  ]);
  return { total, published, draft: total - published, care, partner, featured };
};

const getSingleService = async (id: string) => {
  const service = await Service.findOne({ _id: id, isDeleted: false });
  if (!service) throw notFound();
  return service;
};

const createService = async (payload: Partial<IService>) => {
  await assertTitleAvailable(payload.title);

  // Without a position, the new service goes to the end
  let order = payload.order;
  if (order === undefined) {
    const last = await Service.findOne({ isDeleted: false }).sort({ order: -1 }).select("order");
    order = (last?.order ?? 0) + 1;
  }

  const service = await Service.create({ ...payload, order });
  await revalidateFrontend(["services"]);
  return service;
};

const updateService = async (id: string, payload: Partial<IService>) => {
  await getSingleService(id);
  await assertTitleAvailable(payload.title, id);

  const service = await Service.findOneAndUpdate({ _id: id, isDeleted: false }, payload, {
    new: true,
    runValidators: true,
  });
  if (!service) throw notFound();
  await revalidateFrontend(["services"]);
  return service;
};

const deleteService = async (id: string) => {
  const service = await Service.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!service) throw notFound();
  await revalidateFrontend(["services"]);
  return service;
};

export const ServiceServices = {
  getPublishedServices,
  getAllServices,
  getServiceStats,
  getSingleService,
  createService,
  updateService,
  deleteService,
};
