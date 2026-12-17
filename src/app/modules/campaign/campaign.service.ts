import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { bdDay } from "../intakeEvent/intakeEvent.constants";
import { saveWithImage } from "../media/media.attach";
import { ICampaign } from "./campaign.interface";
import { Campaign } from "./campaign.model";

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Campaign not found");

// Where the dates put a campaign today. Worked out on every request, so it cannot go stale.
const withSchedule = (doc: { startsOn: string; endsOn: string; toObject: () => object }) => {
  const today = bdDay();
  const schedule =
    doc.endsOn && doc.endsOn < today ? "Ended" : doc.startsOn > today ? "Scheduled" : "Running";
  return { ...doc.toObject(), schedule };
};

const assertDateOrder = (startsOn = "", endsOn = "") => {
  if (startsOn && endsOn && endsOn < startsOn) {
    throw new AppError(httpStatus.BAD_REQUEST, "The end date is before the start date");
  }
};

// Only one campaign runs at a time: a published one may not share a day with another.
// Days already past do not count, so an ended campaign never blocks a new one.
const assertNoOverlap = async (startsOn = "", endsOn = "", ownId?: string) => {
  const today = bdDay();
  const from = startsOn > today ? startsOn : today;
  if (endsOn && endsOn < from) return;

  const other = await Campaign.findOne({
    ...(ownId ? { _id: { $ne: ownId } } : {}),
    isDeleted: false,
    isPublished: true,
    $or: [{ endsOn: "" }, { endsOn: { $gte: from } }],
    ...(endsOn ? { startsOn: { $lte: endsOn } } : {}),
  }).select("title");
  if (other) {
    throw new AppError(
      httpStatus.CONFLICT,
      `"${other.title}" is already published for these dates. Unpublish it first, or change the dates.`,
    );
  }
};

const running = () => ({
  isDeleted: false,
  isPublished: true,
  // "" sorts before every date, so it passes as a start
  startsOn: { $lte: bdDay() },
  $or: [{ endsOn: "" }, { endsOn: { $gte: bdDay() } }],
});

// ---- Public: the one campaign to show now, or null ----

const getActiveCampaign = async () =>
  Campaign.findOne(running())
    .select("title badge text image highlights buttonLabel buttonLink autoCloseSeconds repeatAfterMinutes updatedAt")
    .sort({ createdAt: -1 });

// ---- Admin ----

const getAllCampaigns = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Campaign.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(["title", "badge"])
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data: data.map(withSchedule), meta };
};

const getCampaignStats = async () => {
  const live = { isDeleted: false };
  const [total, published, runningNow, ended] = await Promise.all([
    Campaign.countDocuments(live),
    Campaign.countDocuments({ ...live, isPublished: true }),
    Campaign.countDocuments(running()),
    // "$gt: ''" leaves out those with no end date
    Campaign.countDocuments({ ...live, endsOn: { $gt: "", $lt: bdDay() } }),
  ]);
  return { total, published, draft: total - published, running: runningNow, ended };
};

const findLive = async (id: string) => {
  const campaign = await Campaign.findOne({ _id: id, isDeleted: false });
  if (!campaign) throw notFound();
  return campaign;
};

const getSingleCampaign = async (id: string) => withSchedule(await findLive(id));

const createCampaign = async (
  payload: Partial<ICampaign>,
  userId: string,
  file?: Express.Multer.File,
) => {
  assertDateOrder(payload.startsOn, payload.endsOn);
  if (payload.isPublished) await assertNoOverlap(payload.startsOn, payload.endsOn);
  const campaign = await saveWithImage(file, payload.title as string, userId, (image) =>
    Campaign.create({ ...payload, ...(image ? { image } : {}) }),
  );
  await revalidateFrontend(["campaigns"]);
  return campaign;
};

// A replaced image stays in the media library, where it can be deleted
const updateCampaign = async (
  id: string,
  payload: Partial<ICampaign>,
  userId: string,
  file?: Express.Multer.File,
) => {
  const existing = await findLive(id);
  assertDateOrder(payload.startsOn ?? existing.startsOn, payload.endsOn ?? existing.endsOn);
  if (payload.isPublished ?? existing.isPublished) {
    await assertNoOverlap(payload.startsOn ?? existing.startsOn, payload.endsOn ?? existing.endsOn, id);
  }
  const campaign = await saveWithImage(file, payload.title ?? existing.title, userId, async (image) => {
    const updated = await Campaign.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { ...payload, ...(image ? { image } : {}) },
      { new: true, runValidators: true },
    );
    if (!updated) throw notFound();
    return updated;
  });
  await revalidateFrontend(["campaigns"]);
  return campaign;
};

const deleteCampaign = async (id: string) => {
  const campaign = await Campaign.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!campaign) throw notFound();
  await revalidateFrontend(["campaigns"]);
  return campaign;
};

export const CampaignServices = {
  getActiveCampaign,
  getAllCampaigns,
  getCampaignStats,
  getSingleCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
};
