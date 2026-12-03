import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { countrySearchableFields, PUBLIC_COUNTRY_PROJECTION } from "./country.constants";
import { saveWithImage } from "../media/media.attach";
import { University } from "../university/university.model";
import { ICountry } from "./country.interface";
import { Country } from "./country.model";

// Checked here for a readable message; the partial unique index is the real guarantee
const assertNameAvailable = async (name?: string, excludeId?: string) => {
  if (!name) return;
  const sameName = await Country.findOne({
    name,
    isDeleted: false,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).collation({ locale: "en", strength: 2 });
  if (sameName) throw new AppError(httpStatus.CONFLICT, "A country with this name already exists");
};

// ---- Public: published, non-deleted records only ----

const getPublishedCountries = async (query: Record<string, string>) => {
  const filter = {
    isDeleted: false,
    isPublished: true,
    ...(query.featured === "true" ? { isFeatured: true } : {}),
  };
  // A short, fixed list, so it is not paginated
  return Country.find(filter).select(PUBLIC_COUNTRY_PROJECTION).sort({ order: 1, name: 1 });
};

const getPublishedCountryBySlug = async (slug: string) => {
  const country = await Country.findOne({ slug, isDeleted: false, isPublished: true }).select(
    PUBLIC_COUNTRY_PROJECTION,
  );
  if (!country) throw new AppError(httpStatus.NOT_FOUND, "Country not found");
  return country;
};

// ---- Admin ----

const getAllCountries = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Country.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(countrySearchableFields)
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getCountryStats = async () => {
  const live = { isDeleted: false };
  const [total, published, featured, missingDetails, missingImage] = await Promise.all([
    Country.countDocuments(live),
    Country.countDocuments({ ...live, isPublished: true }),
    // Only published countries can actually show on the home page
    Country.countDocuments({ ...live, isPublished: true, isFeatured: true }),
    // Any empty key fact shows "To be confirmed" on the website ($in null also matches a missing field)
    Country.countDocuments({
      ...live,
      $or: [
        { tuition: { $in: ["", null] } },
        { visa: { $in: ["", null] } },
        { workRules: { $in: ["", null] } },
        { "intakes.0": { $exists: false } },
      ],
    }),
    Country.countDocuments({ ...live, image: { $in: ["", null] } }),
  ]);
  return { total, published, draft: total - published, featured, missingDetails, missingImage };
};

const getSingleCountry = async (id: string) => {
  const country = await Country.findOne({ _id: id, isDeleted: false });
  if (!country) throw new AppError(httpStatus.NOT_FOUND, "Country not found");
  return country;
};

const createCountry = async (
  payload: Partial<ICountry>,
  userId: string,
  file?: Express.Multer.File,
) => {
  await assertNameAvailable(payload.name); // checked before anything is written to disk
  const country = await saveWithImage(file, payload.name as string, userId, (image) =>
    Country.create({ ...payload, ...(image ? { image } : {}) }), // the model adds the slug
  );
  await revalidateFrontend(["countries"]);
  return country;
};

// Renaming does not change the slug, so published URLs keep working.
// A replaced image stays in the media library, where it can be deleted.
const updateCountry = async (
  id: string,
  payload: Partial<ICountry>,
  userId: string,
  file?: Express.Multer.File,
) => {
  const existing = await getSingleCountry(id);
  await assertNameAvailable(payload.name, id);
  const country = await saveWithImage(file, payload.name ?? existing.name, userId, async (image) => {
    const updated = await Country.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { ...payload, ...(image ? { image } : {}) },
      { new: true, runValidators: true },
    );
    if (!updated) throw new AppError(httpStatus.NOT_FOUND, "Country not found");
    return updated;
  });
  await revalidateFrontend(["countries"]);
  return country;
};

const deleteCountry = async (id: string) => {
  // Its universities would be left pointing at nothing
  const universities = await University.countDocuments({ country: id, isDeleted: false });
  if (universities > 0) {
    throw new AppError(
      httpStatus.CONFLICT,
      `Move or delete this country's ${universities} universities first, or unpublish the country`,
    );
  }

  const country = await Country.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!country) throw new AppError(httpStatus.NOT_FOUND, "Country not found");
  await revalidateFrontend(["countries"]);
  return country;
};

export const CountryServices = {
  getPublishedCountries,
  getPublishedCountryBySlug,
  getAllCountries,
  getCountryStats,
  getSingleCountry,
  createCountry,
  updateCountry,
  deleteCountry,
};
