import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { Country } from "../country/country.model";
import { PUBLIC_CONTINENT_PROJECTION } from "./continent.constants";
import { IContinent } from "./continent.interface";
import { Continent } from "./continent.model";

const SORT = { order: 1, name: 1 } as const;

// Checked here for a readable message; the partial unique index is the real guarantee
const assertNameAvailable = async (name?: string, excludeId?: string) => {
  if (!name) return;
  const sameName = await Continent.findOne({
    name,
    isDeleted: false,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).collation({ locale: "en", strength: 2 });
  if (sameName) throw new AppError(httpStatus.CONFLICT, "A continent with this name already exists");
};

/** Public: every live continent. The website hides the ones without published countries. */
const getContinents = async () => Continent.find({ isDeleted: false }).select(PUBLIC_CONTINENT_PROJECTION).sort(SORT);

/** Admin: every live continent with how many live countries (drafts included) use it. */
const getAdminContinents = async () => {
  const [continents, counts] = await Promise.all([
    Continent.find({ isDeleted: false }).sort(SORT).lean(),
    Country.aggregate<{ _id: string; count: number }>([
      { $match: { isDeleted: false } },
      { $group: { _id: "$continent", count: { $sum: 1 } } },
    ]),
  ]);
  const bySlug = new Map(counts.map((c) => [c._id, c.count]));
  return continents.map((c) => ({ ...c, countryCount: bySlug.get(c.slug) ?? 0 }));
};

const getSingleContinent = async (id: string) => {
  const continent = await Continent.findOne({ _id: id, isDeleted: false });
  if (!continent) throw new AppError(httpStatus.NOT_FOUND, "Continent not found");
  return continent;
};

/** Throws unless `slug` belongs to a live continent. "" (not set) is allowed. */
const assertContinentExists = async (slug?: string) => {
  if (!slug) return;
  if (!(await Continent.exists({ slug, isDeleted: false }))) {
    throw new AppError(httpStatus.BAD_REQUEST, "Choose a continent from the list");
  }
};

const createContinent = async (payload: Partial<IContinent>) => {
  await assertNameAvailable(payload.name);
  // Without an order a new continent goes to the end
  const order =
    payload.order ?? ((await Continent.findOne({ isDeleted: false }).sort({ order: -1 }))?.order ?? 0) + 1;
  const continent = await Continent.create({ ...payload, order }); // the model adds the slug
  await revalidateFrontend(["countries"]);
  return continent;
};

// Renaming keeps the slug, so countries and URLs keep working
const updateContinent = async (id: string, payload: Partial<IContinent>) => {
  await getSingleContinent(id);
  await assertNameAvailable(payload.name, id);
  const continent = await Continent.findOneAndUpdate({ _id: id, isDeleted: false }, payload, {
    new: true,
    runValidators: true,
  });
  if (!continent) throw new AppError(httpStatus.NOT_FOUND, "Continent not found");
  await revalidateFrontend(["countries"]);
  return continent;
};

const deleteContinent = async (id: string) => {
  const existing = await getSingleContinent(id);
  // Its countries would be left pointing at nothing
  const countries = await Country.countDocuments({ continent: existing.slug, isDeleted: false });
  if (countries > 0) {
    throw new AppError(
      httpStatus.CONFLICT,
      `Move this continent's ${countries} ${countries === 1 ? "country" : "countries"} to another continent first`,
    );
  }
  const continent = await Continent.findOneAndUpdate({ _id: id, isDeleted: false }, { isDeleted: true }, { new: true });
  if (!continent) throw new AppError(httpStatus.NOT_FOUND, "Continent not found");
  await revalidateFrontend(["countries"]);
  return continent;
};

export const ContinentServices = {
  getContinents,
  getAdminContinents,
  getSingleContinent,
  assertContinentExists,
  createContinent,
  updateContinent,
  deleteContinent,
};
