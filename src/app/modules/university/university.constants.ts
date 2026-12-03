// The public site keeps the same lists (frontend: lib/universityOptions.ts)
export const UNIVERSITY_TYPES = ["Partner", "Non-partner", "Research Listing"] as const;

export const STUDY_LEVELS = [
  "Foundation", "Diploma", "Undergraduate", "Postgraduate", "PhD / Research",
] as const;

export const INTAKE_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

// CSV import. The template in the admin panel has the same columns. Images are not imported.
export const IMPORT_COLUMNS = [
  "name", "country", "city", "type", "intro", "website", "levels", "subjects",
  "ielts", "tuition_fee", "fee_note", "intakes", "order", "featured", "published",
] as const;
export const IMPORT_MAX_ROWS = 200;
// Keeps the JSON request under the express.json() limit of 100 KB
export const IMPORT_MAX_CHARS = 45_000;

export const universitySearchableFields = ["name", "slug", "city"];

// Slugs that would collide with routes under /university
export const RESERVED_SLUGS = ["admin", "filters"];

// Fields the public endpoints must not expose
export const PUBLIC_UNIVERSITY_PROJECTION = "-isDeleted -isPublished -createdAt";

export const PUBLIC_PAGE_SIZE = 12;
export const PUBLIC_MAX_PAGE_SIZE = 50;
