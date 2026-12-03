// The admin panel repeats this list (frontend: lib/api/adminInquiries.ts)
export const INQUIRY_STATUSES = ["New", "Contacted", "Closed"] as const;

// Public form submissions per IP. Generous because with the production proxy, and for
// students behind one office or mobile network, many people can share an address.
export const SUBMIT_WINDOW_MS = 10 * 60 * 1000;
export const SUBMIT_MAX_PER_WINDOW = 30;

// The same phone number sending the same message again within this time is a double submit
export const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

export const PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;
export const EXPORT_MAX_ROWS = 5000;
export const RECENT_COUNT = 5;

// Dates in filters, the dashboard and exports are Bangladesh days (UTC+6, no summer time)
export const TIME_ZONE_OFFSET = "+06:00";
export const TIME_ZONE_OFFSET_MS = 6 * 60 * 60 * 1000;
export const MAX_RANGE_DAYS = 1830;
// Longer dashboard ranges are charted by month
export const MAX_DAILY_POINTS = 62;
