// The admin dashboard's content figures and lists. Inquiry counts and charts come from
// modules/inquiry (GET /inquiry/dashboard). Every part is limited to what the signed-in
// user's role may read.
import { Model } from "mongoose";
import { Article } from "../article/article.model";
import { Campaign } from "../campaign/campaign.model";
import { Country } from "../country/country.model";
import { Download } from "../download/download.model";
import { Faq } from "../faq/faq.model";
import { Inquiry } from "../inquiry/inquiry.model";
import { bdDay, intakeStatus } from "../intakeEvent/intakeEvent.constants";
import { IntakeEvent } from "../intakeEvent/intakeEvent.model";
import { Media } from "../media/media.model";
import { Partner } from "../partner/partner.model";
import { Program } from "../program/program.model";
import { IAuthUser } from "../role/role.interface";
import { Scholarship } from "../scholarship/scholarship.model";
import { Service } from "../service/service.model";
import { TeamMember } from "../teamMember/teamMember.model";
import { Testimonial } from "../testimonial/testimonial.model";
import { University } from "../university/university.model";
import { User } from "../user/user.model";

const LIST_SIZE = 5;
const DEADLINE_COUNT = 4;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

interface Source {
  resource: string; // the permission resource
  type: string;
  // The models have different document types; only common fields are read
  model: Model<any>;
  nameField: string;
}

const source = (resource: string, type: string, model: Model<any>, nameField: string): Source => ({
  resource,
  type,
  model,
  nameField,
});

const contentSources: Source[] = [
  source("country", "Country", Country, "name"),
  source("university", "University", University, "name"),
  source("program", "Study program", Program, "name"),
  source("scholarship", "Scholarship", Scholarship, "name"),
  source("service", "Service", Service, "title"),
  source("article", "Article", Article, "title"),
  source("faq", "FAQ", Faq, "question"),
  source("download", "Download", Download, "title"),
  source("intakeEvent", "Intake", IntakeEvent, "title"),
  source("testimonial", "Testimonial", Testimonial, "name"),
  source("teamMember", "Team member", TeamMember, "name"),
  source("partner", "Partner", Partner, "name"),
  source("campaign", "Campaign", Campaign, "title"),
];

// The content types that get a count card
const STAT_RESOURCES = ["university", "country", "program", "article"];

type Can = (permission: string) => boolean;

const getStats = async (can: Can) => {
  const weekAgo = new Date(Date.now() - WEEK_MS);
  const published = { isDeleted: false, isPublished: true };

  return Promise.all(
    STAT_RESOURCES.map((resource) => contentSources.find((s) => s.resource === resource) as Source)
      .filter((s) => can(`${s.resource}:read`))
      .map(async ({ resource, model }) => {
        const [count, addedThisWeek] = await Promise.all([
          model.countDocuments(published),
          // Published now and created in the last 7 days
          model.countDocuments({ ...published, createdAt: { $gte: weekAgo } }),
        ]);
        return { resource, published: count, addedThisWeek };
      }),
  );
};

// The latest additions and edits, drafts included
const getContentUpdates = async (can: Can) => {
  const found = await Promise.all(
    contentSources
      .filter((s) => can(`${s.resource}:read`))
      .map(async ({ resource, type, model, nameField }) => {
        const records = await model
          .find({ isDeleted: false })
          .select(`${nameField} createdAt updatedAt`)
          .sort({ updatedAt: -1 })
          .limit(LIST_SIZE)
          .lean<Record<string, any>[]>();
        return records.map((record) => ({
          id: String(record._id),
          resource,
          type,
          name: String(record[nameField] ?? ""),
          // Mongoose gives both the same time on creation
          action: +record.updatedAt - +record.createdAt < 1000 ? "added" : "updated",
          at: record.updatedAt as Date,
        }));
      }),
  );
  return found.flat().sort((a, b) => +b.at - +a.at).slice(0, LIST_SIZE);
};

// Published intakes, which the website shows to everyone
const getDeadlines = async () => {
  const events = await IntakeEvent.find({
    isDeleted: false,
    isPublished: true,
    deadline: { $gte: bdDay() },
  })
    .select("title countries opensAt deadline")
    .sort({ deadline: 1, title: 1 })
    .limit(DEADLINE_COUNT)
    .populate<{ countries: { name: string }[] }>({
      path: "countries",
      match: { isDeleted: false },
      select: "name",
    });

  return events.map((e) => ({
    id: String(e._id),
    title: e.title,
    countries: e.countries.map((c) => c.name),
    deadline: e.deadline,
    status: intakeStatus(e.opensAt, e.deadline),
  }));
};

interface Activity {
  id: string;
  kind: "login" | "inquiry" | "note" | "upload";
  text: string;
  at: Date;
}

// Put together from the times the records already keep. It is not an audit log: edits and
// deletions are not recorded with who made them, and only each user's latest sign-in is kept.
const recentLogins = async (): Promise<Activity[]> => {
  const users = await User.find({ isDeleted: false, lastLoginAt: { $ne: null } })
    .select("name lastLoginAt")
    .sort({ lastLoginAt: -1 })
    .limit(LIST_SIZE);
  return users.map((u) => ({
    id: `login-${u._id}`,
    kind: "login",
    text: `${u.name} signed in`,
    at: u.lastLoginAt as Date,
  }));
};

const recentInquiries = async (): Promise<Activity[]> => {
  const inquiries = await Inquiry.find({ isDeleted: false })
    .select("name createdAt")
    .sort({ createdAt: -1 })
    .limit(LIST_SIZE);
  return inquiries.map((i) => ({
    id: `inquiry-${i._id}`,
    kind: "inquiry",
    text: `New inquiry from ${i.name}`,
    at: i.createdAt,
  }));
};

const recentNotes = async (): Promise<Activity[]> => {
  const notes = await Inquiry.aggregate<{
    name: string;
    note: { _id: unknown; createdAt: Date };
    author: { name: string }[];
  }>([
    { $match: { isDeleted: false, "notes.0": { $exists: true } } },
    { $unwind: "$notes" },
    { $sort: { "notes.createdAt": -1 } },
    { $limit: LIST_SIZE },
    { $project: { name: 1, note: "$notes" } },
    { $lookup: { from: User.collection.name, localField: "note.author", foreignField: "_id", as: "author" } },
  ]);
  return notes.map((n) => ({
    id: `note-${n.note._id}`,
    kind: "note",
    // The note itself is left out: it can hold personal details
    text: `${n.author[0]?.name ?? "A former user"} added a note to ${n.name}'s inquiry`,
    at: n.note.createdAt,
  }));
};

const recentUploads = async (): Promise<Activity[]> => {
  const files = await Media.find()
    .select("originalName uploadedBy createdAt")
    .sort({ createdAt: -1 })
    .limit(LIST_SIZE)
    .populate<{ uploadedBy: { name: string } | null }>("uploadedBy", "name")
    .lean();
  return files.map((f: any) => ({
    id: `upload-${f._id}`,
    kind: "upload",
    text: `${f.uploadedBy?.name ?? "A former user"} uploaded ${f.originalName}`,
    at: f.createdAt as Date,
  }));
};

const getActivity = async (can: Can) => {
  const found = await Promise.all([
    can("user:read") ? recentLogins() : [],
    can("inquiry:read") ? recentInquiries() : [],
    can("inquiry:read") ? recentNotes() : [],
    can("media:read") ? recentUploads() : [],
  ]);
  return found.flat().sort((a, b) => +b.at - +a.at).slice(0, LIST_SIZE);
};

const getOverview = async (user: IAuthUser) => {
  const can: Can = (permission) => user.isSuperAdmin || user.permissions.includes(permission);
  const [stats, contentUpdates, deadlines, activity] = await Promise.all([
    getStats(can),
    getContentUpdates(can),
    getDeadlines(),
    getActivity(can),
  ]);
  return { stats, contentUpdates, deadlines, activity };
};

export const DashboardServices = { getOverview };
