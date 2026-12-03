import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { Country } from "../country/country.model";
import { bdDay, CLOSING_SOON_DAYS, intakeStatus } from "./intakeEvent.constants";
import { IntakeEvent } from "./intakeEvent.model";

// Countries arrive as id strings from the validated request body
type IntakeEventPayload = {
  title?: string;
  countries?: string[];
  opensAt?: string;
  deadline?: string;
  isPublished?: boolean;
};

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Intake not found");

const withStatus = (doc: { opensAt: string; deadline: string; toObject: () => object }) => ({
  ...doc.toObject(),
  status: intakeStatus(doc.opensAt, doc.deadline),
});

const assertCountriesExist = async (ids?: string[]) => {
  if (!ids) return;
  const unique = [...new Set(ids)];
  const found = await Country.countDocuments({ _id: { $in: unique }, isDeleted: false });
  if (found !== unique.length) {
    throw new AppError(httpStatus.BAD_REQUEST, "One of the chosen countries no longer exists");
  }
};

const assertDateOrder = (opensAt: string, deadline: string) => {
  if (opensAt && opensAt > deadline) {
    throw new AppError(httpStatus.BAD_REQUEST, "The opening date must not be after the deadline");
  }
};

// ---- Public: published intakes whose deadline has not passed ----

const getPublishedIntakeEvents = async () => {
  const events = await IntakeEvent.find({
    isDeleted: false,
    isPublished: true,
    deadline: { $gte: bdDay() },
  })
    .select("title countries opensAt deadline")
    .sort({ deadline: 1, title: 1 })
    // Unpublished and deleted countries are left out of the list
    .populate({ path: "countries", match: { isDeleted: false, isPublished: true }, select: "name slug" });

  return events.filter((e) => e.countries.length > 0).map(withStatus);
};

// ---- Admin ----

const getAllIntakeEvents = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(IntakeEvent.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(["title"])
    .sort()
    .fields()
    .paginate();

  const meta = await qb.getMeta();
  const events = await qb
    .build()
    .populate({ path: "countries", match: { isDeleted: false }, select: "name slug" });
  return { data: events.map(withStatus), meta };
};

const getIntakeEventStats = async () => {
  const live = { isDeleted: false };
  const published = { ...live, isPublished: true };
  const today = bdDay();
  const [total, publishedCount, closingSoon, closed] = await Promise.all([
    IntakeEvent.countDocuments(live),
    IntakeEvent.countDocuments(published),
    IntakeEvent.countDocuments({
      ...published,
      deadline: { $gte: today, $lte: bdDay(CLOSING_SOON_DAYS) },
      $or: [{ opensAt: "" }, { opensAt: { $lte: today } }],
    }),
    IntakeEvent.countDocuments({ ...live, deadline: { $lt: today } }),
  ]);
  return { total, published: publishedCount, draft: total - publishedCount, closingSoon, closed };
};

const findLive = async (id: string) => {
  const event = await IntakeEvent.findOne({ _id: id, isDeleted: false });
  if (!event) throw notFound();
  return event;
};

const getSingleIntakeEvent = async (id: string) => withStatus(await findLive(id));

const createIntakeEvent = async (payload: IntakeEventPayload) => {
  await assertCountriesExist(payload.countries);
  assertDateOrder(payload.opensAt ?? "", payload.deadline as string);

  const event = await IntakeEvent.create({
    ...payload,
    countries: (payload.countries as string[]).map((id) => new Types.ObjectId(id)),
  });
  await revalidateFrontend(["resources"]);
  return event;
};

const updateIntakeEvent = async (id: string, payload: IntakeEventPayload) => {
  const existing = await findLive(id);
  await assertCountriesExist(payload.countries);
  assertDateOrder(payload.opensAt ?? existing.opensAt, payload.deadline ?? existing.deadline);

  const event = await IntakeEvent.findOneAndUpdate({ _id: id, isDeleted: false }, payload, {
    new: true,
    runValidators: true,
  });
  if (!event) throw notFound();
  await revalidateFrontend(["resources"]);
  return event;
};

const deleteIntakeEvent = async (id: string) => {
  const event = await IntakeEvent.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!event) throw notFound();
  await revalidateFrontend(["resources"]);
  return event;
};

export const IntakeEventServices = {
  getPublishedIntakeEvents,
  getAllIntakeEvents,
  getIntakeEventStats,
  getSingleIntakeEvent,
  createIntakeEvent,
  updateIntakeEvent,
  deleteIntakeEvent,
};
