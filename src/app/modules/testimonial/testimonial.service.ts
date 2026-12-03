import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { saveWithImage } from "../media/media.attach";
import { ITestimonial } from "./testimonial.interface";
import { Testimonial } from "./testimonial.model";

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Testimonial not found");

// ---- Public: published, non-deleted records only ----

const getPublishedTestimonials = async () =>
  // A short list, so it is not paginated
  Testimonial.find({ isDeleted: false, isPublished: true })
    .select("name course quote image order updatedAt")
    .sort({ order: 1, createdAt: 1 });

// ---- Admin ----

const getAllTestimonials = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Testimonial.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(["name", "course", "quote"])
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getTestimonialStats = async () => {
  const live = { isDeleted: false };
  const [total, published, missingImage] = await Promise.all([
    Testimonial.countDocuments(live),
    Testimonial.countDocuments({ ...live, isPublished: true }),
    Testimonial.countDocuments({ ...live, image: { $in: ["", null] } }),
  ]);
  return { total, published, draft: total - published, missingImage };
};

const getSingleTestimonial = async (id: string) => {
  const testimonial = await Testimonial.findOne({ _id: id, isDeleted: false });
  if (!testimonial) throw notFound();
  return testimonial;
};

const createTestimonial = async (
  payload: Partial<ITestimonial>,
  userId: string,
  file?: Express.Multer.File,
) => {
  // Without a position, the new testimonial goes to the end
  let order = payload.order;
  if (order === undefined) {
    const last = await Testimonial.findOne({ isDeleted: false }).sort({ order: -1 }).select("order");
    order = (last?.order ?? 0) + 1;
  }

  const testimonial = await saveWithImage(file, payload.name as string, userId, (image) =>
    Testimonial.create({ ...payload, order, ...(image ? { image } : {}) }),
  );
  await revalidateFrontend(["testimonials"]);
  return testimonial;
};

// A replaced image stays in the media library, where it can be deleted
const updateTestimonial = async (
  id: string,
  payload: Partial<ITestimonial>,
  userId: string,
  file?: Express.Multer.File,
) => {
  const existing = await getSingleTestimonial(id);
  const testimonial = await saveWithImage(file, payload.name ?? existing.name, userId, async (image) => {
    const updated = await Testimonial.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { ...payload, ...(image ? { image } : {}) },
      { new: true, runValidators: true },
    );
    if (!updated) throw notFound();
    return updated;
  });
  await revalidateFrontend(["testimonials"]);
  return testimonial;
};

const deleteTestimonial = async (id: string) => {
  const testimonial = await Testimonial.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!testimonial) throw notFound();
  await revalidateFrontend(["testimonials"]);
  return testimonial;
};

export const TestimonialServices = {
  getPublishedTestimonials,
  getAllTestimonials,
  getTestimonialStats,
  getSingleTestimonial,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
};
