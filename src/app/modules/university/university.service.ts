import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { Country } from "../country/country.model";
import { saveWithImage } from "../media/media.attach";
import {
  PUBLIC_MAX_PAGE_SIZE,
  PUBLIC_PAGE_SIZE,
  PUBLIC_UNIVERSITY_PROJECTION,
  universitySearchableFields,
} from "./university.constants";
import { IUniversity } from "./university.interface";
import { University } from "./university.model";

const COUNTRY_FIELDS = "name slug code";

type UniversityPayload = Partial<Omit<IUniversity, "country">> & { country?: string };

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Query values can be missing or repeated; only a single non-empty string counts
const param = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 100) : "");

const assertCountryExists = async (id?: string) => {
  if (!id) return;
  if (!(await Country.exists({ _id: id, isDeleted: false }))) {
    throw new AppError(httpStatus.BAD_REQUEST, "The selected country does not exist");
  }
};

// Checked here for a readable message; the partial unique index is the real guarantee
const assertNameAvailable = async (name: string, country: string, excludeId?: string) => {
  const sameName = await University.findOne({
    name,
    country,
    isDeleted: false,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).collation({ locale: "en", strength: 2 });
  if (sameName) {
    throw new AppError(httpStatus.CONFLICT, "This country already has a university with this name");
  }
};

// ---- Public: published universities of published countries only ----

const publishedCountries = () =>
  Country.find({ isDeleted: false, isPublished: true }).select(COUNTRY_FIELDS);

const getPublishedUniversities = async (query: Record<string, unknown>) => {
  let countries = await publishedCountries();
  const countrySlug = param(query.country);
  const visibleIds = countries
    .filter((c) => !countrySlug || c.slug === countrySlug)
    .map((c) => c._id);

  const filter: Record<string, unknown> = {
    isDeleted: false,
    isPublished: true,
    country: { $in: visibleIds },
  };

  const level = param(query.level);
  if (level) filter.levels = level;
  const intake = param(query.intake);
  if (intake) filter.intakes = intake;
  const type = param(query.type);
  if (type) filter.type = type;
  const subject = param(query.subject);
  if (subject) filter.subjects = new RegExp(`^${escapeRegex(subject)}$`, "i");
  if (param(query.featured) === "true") filter.isFeatured = true;

  // Universities with an unknown fee or IELTS requirement never match these two
  const maxFee = Number(param(query.maxFee));
  if (param(query.maxFee) && Number.isFinite(maxFee)) filter.tuitionFee = { $lte: maxFee };
  const ielts = Number(param(query.ielts)); // the student's score
  if (param(query.ielts) && Number.isFinite(ielts)) filter.ielts = { $ne: null, $lte: ielts };

  const q = param(query.q);
  if (q) {
    const match = new RegExp(escapeRegex(q), "i");
    countries = countries.filter((c) => match.test(c.name));
    filter.$or = [
      { name: match },
      { city: match },
      { subjects: match },
      { country: { $in: countries.map((c) => c._id) } },
    ];
  }

  const page = Math.max(1, Math.floor(Number(param(query.page))) || 1);
  const limit = Math.min(
    PUBLIC_MAX_PAGE_SIZE,
    Math.max(1, Math.floor(Number(param(query.limit))) || PUBLIC_PAGE_SIZE),
  );

  const [data, total] = await Promise.all([
    University.find(filter)
      .select(PUBLIC_UNIVERSITY_PROJECTION)
      .populate("country", COUNTRY_FIELDS)
      .sort({ order: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    University.countDocuments(filter),
  ]);

  return { data, meta: { page, limit, total, totalPage: Math.ceil(total / limit) } };
};

// Options for the public filter form that depend on the data
const getFilterOptions = async () => {
  const countries = await publishedCountries();
  const subjects: string[] = await University.distinct("subjects", {
    isDeleted: false,
    isPublished: true,
    country: { $in: countries.map((c) => c._id) },
  });
  return { subjects: subjects.sort((a, b) => a.localeCompare(b)) };
};

const getPublishedUniversityBySlug = async (slug: string) => {
  const university = await University.findOne({ slug, isDeleted: false, isPublished: true })
    .select(PUBLIC_UNIVERSITY_PROJECTION)
    .populate({ path: "country", select: COUNTRY_FIELDS, match: { isDeleted: false, isPublished: true } });
  // populate leaves null when the country is hidden, which hides the university too
  if (!university || !university.country) {
    throw new AppError(httpStatus.NOT_FOUND, "University not found");
  }
  return university;
};

// ---- Admin ----

const getAllUniversities = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(University.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(universitySearchableFields)
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([
    qb.build().populate("country", COUNTRY_FIELDS),
    qb.getMeta(),
  ]);
  return { data, meta };
};

const getUniversityStats = async () => {
  const live = { isDeleted: false };
  const [total, published, partners, researchListings, featured, missingDetails, missingImage] =
    await Promise.all([
      University.countDocuments(live),
      University.countDocuments({ ...live, isPublished: true }),
      University.countDocuments({ ...live, type: "Partner" }),
      University.countDocuments({ ...live, type: "Research Listing" }),
      // Only published universities can actually show on the home page
      University.countDocuments({ ...live, isPublished: true, isFeatured: true }),
      // These are what the public filters search on ({ field: null } also matches a missing field)
      University.countDocuments({
        ...live,
        $or: [
          { tuitionFee: null },
          { ielts: null },
          { "levels.0": { $exists: false } },
          { "subjects.0": { $exists: false } },
          { "intakes.0": { $exists: false } },
        ],
      }),
      University.countDocuments({ ...live, image: { $in: ["", null] } }),
    ]);
  return {
    total,
    published,
    draft: total - published,
    partners,
    researchListings,
    featured,
    missingDetails,
    missingImage,
  };
};

const findLive = async (id: string) => {
  const university = await University.findOne({ _id: id, isDeleted: false });
  if (!university) throw new AppError(httpStatus.NOT_FOUND, "University not found");
  return university;
};

const getSingleUniversity = async (id: string) => (await findLive(id)).populate("country", COUNTRY_FIELDS);

const createUniversity = async (payload: UniversityPayload, userId: string, file?: Express.Multer.File) => {
  // Both checked before anything is written to disk
  await assertCountryExists(payload.country);
  await assertNameAvailable(payload.name as string, payload.country as string);

  const university = await saveWithImage(file, payload.name as string, userId, (image) =>
    University.create({ ...payload, ...(image ? { image } : {}) }), // the model adds the slug
  );
  await revalidateFrontend(["universities"]);
  return university;
};

// Renaming does not change the slug, so published URLs keep working.
// A replaced image stays in the media library, where it can be deleted.
const updateUniversity = async (
  id: string,
  payload: UniversityPayload,
  userId: string,
  file?: Express.Multer.File,
) => {
  const existing = await findLive(id);
  await assertCountryExists(payload.country);
  if (payload.name || payload.country) {
    await assertNameAvailable(
      payload.name ?? existing.name,
      payload.country ?? String(existing.country),
      id,
    );
  }

  const university = await saveWithImage(file, payload.name ?? existing.name, userId, async (image) => {
    const updated = await University.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { ...payload, ...(image ? { image } : {}) },
      { new: true, runValidators: true },
    );
    if (!updated) throw new AppError(httpStatus.NOT_FOUND, "University not found");
    return updated;
  });
  await revalidateFrontend(["universities"]);
  return university;
};

const deleteUniversity = async (id: string) => {
  const university = await University.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!university) throw new AppError(httpStatus.NOT_FOUND, "University not found");
  await revalidateFrontend(["universities"]);
  return university;
};

export const UniversityServices = {
  getPublishedUniversities,
  getFilterOptions,
  getPublishedUniversityBySlug,
  getAllUniversities,
  getUniversityStats,
  getSingleUniversity,
  createUniversity,
  updateUniversity,
  deleteUniversity,
};
