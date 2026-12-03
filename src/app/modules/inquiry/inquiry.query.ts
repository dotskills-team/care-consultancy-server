import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelpers/appError";
import {
  INQUIRY_STATUSES,
  MAX_RANGE_DAYS,
  TIME_ZONE_OFFSET,
  TIME_ZONE_OFFSET_MS,
} from "./inquiry.constants";

export const DAY_MS = 24 * 60 * 60 * 1000;

const badRequest = (message: string) => new AppError(httpStatus.BAD_REQUEST, message);

// Query values can be missing or repeated; only a single non-empty string counts
export const param = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 100) : "");

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Midnight at the start of a "YYYY-MM-DD" day in Bangladesh
const startOfDay = (value: string) => {
  const date = new Date(`${value}T00:00:00${TIME_ZONE_OFFSET}`);
  // The round trip rejects days such as 2026-02-31
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || toDayKey(date) !== value) {
    throw badRequest("Dates must look like 2026-01-31");
  }
  return date;
};

export const toDayKey = (date: Date) =>
  new Date(date.getTime() + TIME_ZONE_OFFSET_MS).toISOString().slice(0, 10);

// "from" and "to" are whole days, both included. `end` is the first moment after "to".
export const parseRange = (from: string, to: string) => {
  const start = startOfDay(from);
  const end = new Date(startOfDay(to).getTime() + DAY_MS);
  const days = (end.getTime() - start.getTime()) / DAY_MS;
  if (days < 1) throw badRequest("The start date is after the end date");
  if (days > MAX_RANGE_DAYS) throw badRequest("Choose a shorter date range");
  return { start, end, days };
};

// Shared by the list and the CSV export. Built field by field: nothing from the query
// string reaches the database as it is.
export const buildFilter = (query: Record<string, unknown>, userId: string) => {
  const filter: Record<string, unknown> = { isDeleted: false };

  const status = param(query.status);
  if (status) {
    if (!(INQUIRY_STATUSES as readonly string[]).includes(status)) throw badRequest("Unknown status");
    filter.status = status;
  }

  // "me", "none" or a user id
  const assignedTo = param(query.assignedTo);
  if (assignedTo === "none") filter.assignedTo = null;
  else if (assignedTo === "me") filter.assignedTo = userId;
  else if (assignedTo) {
    if (!Types.ObjectId.isValid(assignedTo)) throw badRequest("Unknown counsellor");
    filter.assignedTo = assignedTo;
  }

  const from = param(query.from);
  const to = param(query.to);
  if (from || to) {
    filter.createdAt = {
      ...(from ? { $gte: startOfDay(from) } : {}),
      ...(to ? { $lt: new Date(startOfDay(to).getTime() + DAY_MS) } : {}),
    };
  }

  const searchTerm = param(query.searchTerm);
  if (searchTerm) {
    const match = new RegExp(escapeRegex(searchTerm), "i");
    filter.$or = [{ name: match }, { phone: match }, { email: match }, { subject: match }, { countries: match }];
  }

  return filter;
};
