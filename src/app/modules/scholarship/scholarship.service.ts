import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { Country } from "../country/country.model";
import { bdDay } from "../intakeEvent/intakeEvent.constants";
import { IScholarship } from "./scholarship.interface";
import { Scholarship } from "./scholarship.model";

// The country arrives as an id string from the validated request body
type ScholarshipPayload = Partial<Omit<IScholarship, "country" | "isDeleted">> & {
  country?: string;
};

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Scholarship not found");

// Worked out on every request, so it can never go stale
const withExpiry = (doc: { deadline: string; toObject: () => object }) => ({
  ...doc.toObject(),
  isExpired: !!doc.deadline && doc.deadline < bdDay(),
});

const assertCountryExists = async (id?: string) => {
  if (id && !(await Country.exists({ _id: id, isDeleted: false }))) {
    throw new AppError(httpStatus.BAD_REQUEST, "The chosen country no longer exists");
  }
};

// ---- Public: published scholarships that are still open ----

const getPublishedScholarships = async () => {
  const scholarships = await Scholarship.find({
    isDeleted: false,
    isPublished: true,
    $or: [{ deadline: "" }, { deadline: { $gte: bdDay() } }],
  })
    .select("name country levels amount provider deadline link order updatedAt")
    // A short list, so it is not paginated
    .sort({ order: 1, createdAt: 1 })
    .populate({ path: "country", match: { isDeleted: false, isPublished: true }, select: "name slug" });

  // Those of unpublished and deleted countries are left out
  return scholarships.filter((s) => !!s.country);
};

// ---- Admin ----

const getAllScholarships = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Scholarship.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(["name", "provider", "amount"])
    .sort()
    .fields()
    .paginate();

  const meta = await qb.getMeta();
  const scholarships = await qb
    .build()
    .populate({ path: "country", match: { isDeleted: false }, select: "name slug" });
  return { data: scholarships.map(withExpiry), meta };
};

const getScholarshipStats = async () => {
  const live = { isDeleted: false };
  const [total, published, expired, missingLink] = await Promise.all([
    Scholarship.countDocuments(live),
    Scholarship.countDocuments({ ...live, isPublished: true }),
    // "$gt: ''" leaves out those with no fixed deadline
    Scholarship.countDocuments({ ...live, deadline: { $gt: "", $lt: bdDay() } }),
    Scholarship.countDocuments({ ...live, link: { $in: ["", null] } }),
  ]);
  return { total, published, draft: total - published, expired, missingLink };
};

const getSingleScholarship = async (id: string) => {
  const scholarship = await Scholarship.findOne({ _id: id, isDeleted: false });
  if (!scholarship) throw notFound();
  return withExpiry(scholarship);
};

const createScholarship = async (payload: ScholarshipPayload) => {
  await assertCountryExists(payload.country);

  // Without a position, the new scholarship goes to the end
  let order = payload.order;
  if (order === undefined) {
    const last = await Scholarship.findOne({ isDeleted: false }).sort({ order: -1 }).select("order");
    order = (last?.order ?? 0) + 1;
  }

  const scholarship = await Scholarship.create({
    ...payload,
    country: new Types.ObjectId(payload.country as string),
    order,
  });
  await revalidateFrontend(["scholarships"]);
  return scholarship;
};

const updateScholarship = async (id: string, payload: ScholarshipPayload) => {
  await assertCountryExists(payload.country);
  const scholarship = await Scholarship.findOneAndUpdate({ _id: id, isDeleted: false }, payload, {
    new: true,
    runValidators: true,
  });
  if (!scholarship) throw notFound();
  await revalidateFrontend(["scholarships"]);
  return scholarship;
};

const deleteScholarship = async (id: string) => {
  const scholarship = await Scholarship.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!scholarship) throw notFound();
  await revalidateFrontend(["scholarships"]);
  return scholarship;
};

export const ScholarshipServices = {
  getPublishedScholarships,
  getAllScholarships,
  getScholarshipStats,
  getSingleScholarship,
  createScholarship,
  updateScholarship,
  deleteScholarship,
};
