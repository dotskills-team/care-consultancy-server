// Who delivers a service; shown as a badge on the website
export const SERVICE_PROVIDERS = ["CARE", "Partner"] as const;

export const serviceSearchableFields = ["title", "description"];

// Fields the public endpoint must not expose
export const PUBLIC_SERVICE_PROJECTION = "-isDeleted -isPublished -createdAt";
