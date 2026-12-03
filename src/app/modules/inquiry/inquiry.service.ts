import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { toCsv } from "../../utils/csv";
import { Role } from "../role/role.model";
import { SUPER_ADMIN_ROLE } from "../role/role.constants";
import { User } from "../user/user.model";
import {
  DUPLICATE_WINDOW_MS,
  EXPORT_MAX_ROWS,
  MAX_DAILY_POINTS,
  MAX_PAGE_SIZE,
  PAGE_SIZE,
  RECENT_COUNT,
  TIME_ZONE_OFFSET,
  TIME_ZONE_OFFSET_MS,
} from "./inquiry.constants";
import { IInquiry, InquiryStatus } from "./inquiry.interface";
import { Inquiry } from "./inquiry.model";
import { buildFilter, DAY_MS, param, parseRange, toDayKey } from "./inquiry.query";

type Submission = Pick<
  IInquiry,
  | "name" | "phone" | "email" | "countries" | "level" | "subject"
  | "education" | "english" | "intake" | "message" | "source"
> & { consent: true; website: string };

const ASSIGNEE_FIELDS = "name";

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Inquiry not found");

// ---- Public ----

// Returns nothing: the sender gets no data back, and a bot or a double submit cannot tell
// that it was not saved
const submitInquiry = async ({ consent: _, website, ...data }: Submission) => {
  if (website) return;

  const repeated = await Inquiry.exists({
    phone: data.phone,
    message: data.message,
    isDeleted: false,
    createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
  });
  if (repeated) return;

  await Inquiry.create({ ...data, consentAt: new Date() });
};

// ---- Admin ----

const getAllInquiries = async (query: Record<string, unknown>, userId: string) => {
  const filter = buildFilter(query, userId);
  const page = Math.max(1, Math.floor(Number(param(query.page))) || 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(Number(param(query.limit))) || PAGE_SIZE));

  const [data, total] = await Promise.all([
    Inquiry.find(filter)
      .select("-notes -isDeleted")
      .populate("assignedTo", ASSIGNEE_FIELDS)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Inquiry.countDocuments(filter),
  ]);
  return { data, meta: { page, limit, total, totalPage: Math.ceil(total / limit) } };
};

const countByStatus = async (match: Record<string, unknown>) => {
  const groups = await Inquiry.aggregate<{ _id: InquiryStatus; value: number }>([
    { $match: match },
    { $group: { _id: "$status", value: { $sum: 1 } } },
  ]);
  const of = (status: InquiryStatus) => groups.find((g) => g._id === status)?.value ?? 0;
  const counts = { new: of("New"), contacted: of("Contacted"), closed: of("Closed") };
  return { total: counts.new + counts.contacted + counts.closed, ...counts };
};

// All-time counts for the cards above the list
const getInquiryStats = async (userId: string) => {
  const [counts, unassigned, mine] = await Promise.all([
    countByStatus({ isDeleted: false }),
    Inquiry.countDocuments({ isDeleted: false, assignedTo: null, status: { $ne: "Closed" } }),
    Inquiry.countDocuments({ isDeleted: false, assignedTo: userId, status: { $ne: "Closed" } }),
  ]);
  return { ...counts, unassigned, mine };
};

// Counts are of inquiries received in the range, by their status now. `previous` is the
// period of the same length just before it.
const getDashboard = async (query: Record<string, unknown>) => {
  const today = toDayKey(new Date());
  const weekAgo = toDayKey(new Date(Date.now() - 6 * DAY_MS));
  const from = param(query.from) || weekAgo;
  const to = param(query.to) || today;
  const { start, end, days } = parseRange(from, to);

  const inRange = { isDeleted: false, createdAt: { $gte: start, $lt: end } };
  const previousStart = new Date(start.getTime() - days * DAY_MS);
  const groupBy: "day" | "month" = days > MAX_DAILY_POINTS ? "month" : "day";

  const [totals, previous, buckets, recent] = await Promise.all([
    countByStatus(inRange),
    countByStatus({ isDeleted: false, createdAt: { $gte: previousStart, $lt: start } }),
    Inquiry.aggregate<{ _id: string; value: number }>([
      { $match: inRange },
      {
        $group: {
          _id: {
            $dateToString: {
              format: groupBy === "day" ? "%Y-%m-%d" : "%Y-%m",
              date: "$createdAt",
              timezone: TIME_ZONE_OFFSET,
            },
          },
          value: { $sum: 1 },
        },
      },
    ]),
    // The latest overall, whatever the range
    Inquiry.find({ isDeleted: false })
      .select("-notes -isDeleted")
      .populate("assignedTo", ASSIGNEE_FIELDS)
      .sort({ createdAt: -1 })
      .limit(RECENT_COUNT),
  ]);

  // Every day (or month) of the range, including the empty ones
  const values = new Map(buckets.map((b) => [b._id, b.value]));
  const keys = new Set<string>();
  for (let time = start.getTime(); time < end.getTime(); time += DAY_MS) {
    const day = toDayKey(new Date(time));
    keys.add(groupBy === "day" ? day : day.slice(0, 7));
  }
  const trend = Array.from(keys).map((date) => ({ date, value: values.get(date) ?? 0 }));

  return { from, to, groupBy, totals, previous, trend, recent };
};

const EXPORT_HEADER = [
  "Received (Dhaka time)", "Name", "Phone", "Email", "Countries", "Level", "Subject",
  "Last education", "English test", "Intake", "Message", "Status", "Counsellor", "Notes", "Page",
];

const toDhakaTime = (date: Date) =>
  new Date(date.getTime() + TIME_ZONE_OFFSET_MS).toISOString().slice(0, 16).replace("T", " ");

// The same filters as the list, without pages. The file is returned as text in the normal
// response, so the admin panel's login and token refresh work as for any other request.
const exportInquiries = async (query: Record<string, unknown>, userId: string) => {
  const filter = buildFilter(query, userId);
  const total = await Inquiry.countDocuments(filter);
  if (total > EXPORT_MAX_ROWS) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `${total} inquiries match. Export at most ${EXPORT_MAX_ROWS} at a time by choosing a date range.`,
    );
  }

  const inquiries = await Inquiry.find(filter)
    .populate<{ assignedTo: { name: string } | null }>("assignedTo", ASSIGNEE_FIELDS)
    .sort({ createdAt: -1 });

  const rows = inquiries.map((i) => [
    toDhakaTime(i.createdAt),
    i.name,
    i.phone,
    i.email,
    i.countries.join("; "),
    i.level,
    i.subject,
    i.education,
    i.english,
    i.intake,
    i.message,
    i.status,
    i.assignedTo?.name ?? "",
    i.notes.map((n) => `${toDhakaTime(n.createdAt)} ${n.text}`).join("\n"),
    i.source,
  ]);

  return {
    filename: `inquiries-${toDayKey(new Date())}.csv`,
    count: rows.length,
    csv: toCsv([EXPORT_HEADER, ...rows]),
  };
};

// Who an inquiry can be given to: active users who are allowed to work on one
const findAssignees = async (userId?: string) => {
  const roles = await Role.find({
    $or: [{ permissions: "inquiry:update" }, { name: SUPER_ADMIN_ROLE, isSystem: true }],
  }).select("_id");
  return User.find({
    ...(userId ? { _id: userId } : {}),
    role: { $in: roles.map((r) => r._id) },
    isActive: true,
    isDeleted: false,
  })
    .select(ASSIGNEE_FIELDS)
    .sort({ name: 1 });
};

const getAssignees = async () => findAssignees();

const getSingleInquiry = async (id: string) => {
  const inquiry = await Inquiry.findOne({ _id: id, isDeleted: false })
    .select("-isDeleted")
    .populate("assignedTo", ASSIGNEE_FIELDS)
    .populate("notes.author", ASSIGNEE_FIELDS);
  if (!inquiry) throw notFound();
  return inquiry;
};

const updateLive = async (id: string, update: Record<string, unknown>) => {
  const updated = await Inquiry.findOneAndUpdate({ _id: id, isDeleted: false }, update, {
    new: true,
    runValidators: true,
  });
  if (!updated) throw notFound();
  return getSingleInquiry(id);
};

const updateStatus = (id: string, status: InquiryStatus) => updateLive(id, { status });

const assignInquiry = async (id: string, assignedTo: string | null) => {
  if (assignedTo && (await findAssignees(assignedTo)).length === 0) {
    throw new AppError(httpStatus.BAD_REQUEST, "This user cannot be given inquiries");
  }
  return updateLive(id, { assignedTo });
};

const addNote = (id: string, text: string, userId: string) =>
  updateLive(id, { $push: { notes: { text, author: userId, createdAt: new Date() } } });

const deleteInquiry = async (id: string) => {
  const inquiry = await Inquiry.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true },
  );
  if (!inquiry) throw notFound();
};

export const InquiryServices = {
  submitInquiry,
  getAllInquiries,
  getInquiryStats,
  getDashboard,
  exportInquiries,
  getAssignees,
  getSingleInquiry,
  updateStatus,
  assignInquiry,
  addNote,
  deleteInquiry,
};
