import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { IFaq } from "./faq.interface";
import { Faq } from "./faq.model";

const notFound = () => new AppError(httpStatus.NOT_FOUND, "FAQ not found");

// Checked here for a readable message; the partial unique index is the real guarantee
const assertQuestionAvailable = async (question?: string, excludeId?: string) => {
  if (!question) return;
  const same = await Faq.findOne({
    question,
    isDeleted: false,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).collation({ locale: "en", strength: 2 });
  if (same) throw new AppError(httpStatus.CONFLICT, "This question already exists");
};

// ---- Public: published, non-deleted records only ----

const getPublishedFaqs = async () =>
  // A short list, so it is not paginated
  Faq.find({ isDeleted: false, isPublished: true })
    .select("question answer order updatedAt")
    .sort({ order: 1, question: 1 });

// ---- Admin ----

const getAllFaqs = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Faq.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(["question", "answer"])
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getFaqStats = async () => {
  const live = { isDeleted: false };
  const [total, published] = await Promise.all([
    Faq.countDocuments(live),
    Faq.countDocuments({ ...live, isPublished: true }),
  ]);
  return { total, published, draft: total - published };
};

const getSingleFaq = async (id: string) => {
  const faq = await Faq.findOne({ _id: id, isDeleted: false });
  if (!faq) throw notFound();
  return faq;
};

const createFaq = async (payload: Partial<IFaq>) => {
  await assertQuestionAvailable(payload.question);

  // Without a position, the new question goes to the end
  let order = payload.order;
  if (order === undefined) {
    const last = await Faq.findOne({ isDeleted: false }).sort({ order: -1 }).select("order");
    order = (last?.order ?? 0) + 1;
  }

  const faq = await Faq.create({ ...payload, order });
  await revalidateFrontend(["resources"]);
  return faq;
};

const updateFaq = async (id: string, payload: Partial<IFaq>) => {
  await getSingleFaq(id);
  await assertQuestionAvailable(payload.question, id);

  const faq = await Faq.findOneAndUpdate({ _id: id, isDeleted: false }, payload, {
    new: true,
    runValidators: true,
  });
  if (!faq) throw notFound();
  await revalidateFrontend(["resources"]);
  return faq;
};

const deleteFaq = async (id: string) => {
  const faq = await Faq.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!faq) throw notFound();
  await revalidateFrontend(["resources"]);
  return faq;
};

export const FaqServices = {
  getPublishedFaqs,
  getAllFaqs,
  getFaqStats,
  getSingleFaq,
  createFaq,
  updateFaq,
  deleteFaq,
};
