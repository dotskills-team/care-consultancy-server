export const countrySearchableFields = ["name", "slug", "intro"];

// Slugs that would collide with routes under /country
export const RESERVED_SLUGS = ["admin"];

// Fields the public endpoints must not expose
export const PUBLIC_COUNTRY_PROJECTION = "-isDeleted -isPublished -createdAt";
