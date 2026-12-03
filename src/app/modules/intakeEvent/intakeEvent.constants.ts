// An open intake this close to its deadline is shown as "Closing soon"
export const CLOSING_SOON_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;
const BD_OFFSET_MS = 6 * 60 * 60 * 1000;

/** Today in Bangladesh (UTC+6), or `daysAhead` days from now, as "YYYY-MM-DD" */
export const bdDay = (daysAhead = 0) =>
  new Date(Date.now() + BD_OFFSET_MS + daysAhead * DAY_MS).toISOString().slice(0, 10);

export type IntakeStatus = "Upcoming" | "Open" | "Closing soon" | "Closed";

// Worked out from the dates on every request, so it can never go stale
export const intakeStatus = (opensAt: string, deadline: string): IntakeStatus => {
  const today = bdDay();
  if (deadline < today) return "Closed";
  if (opensAt && opensAt > today) return "Upcoming";
  return deadline <= bdDay(CLOSING_SOON_DAYS) ? "Closing soon" : "Open";
};
