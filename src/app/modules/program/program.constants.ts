// The two sections of the public /programs page (frontend: lib/api/programs.ts)
export const PROGRAM_KINDS = ["level", "subject"] as const;

// CSV import. The template in the admin panel has the same columns.
export const IMPORT_COLUMNS = [
  "kind", "name", "description", "subjects", "icon", "order", "published",
] as const;
export const IMPORT_MAX_ROWS = 200;
// Keeps the JSON request under the express.json() limit of 100 KB
export const IMPORT_MAX_CHARS = 45_000;

export const programSearchableFields = ["name", "description", "subjects"];

// Fields the public endpoint must not expose
export const PUBLIC_PROGRAM_PROJECTION = "-isDeleted -isPublished -createdAt";
