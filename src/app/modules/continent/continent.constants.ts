// "none" is the admin country filter for countries without a continent; "all" is the
// public /destinations?continent=all view
export const RESERVED_CONTINENT_SLUGS = ["admin", "none", "all"];

export const PUBLIC_CONTINENT_PROJECTION = "name slug emoji order";

// Slug shape, for query values that are matched against stored slugs
export const CONTINENT_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
