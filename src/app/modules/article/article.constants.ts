export const ARTICLE_KINDS = ["guide", "blog"] as const;

// Slugs that are already pages under /resources, or API routes
export const RESERVED_SLUGS = ["blog", "admin"];

export const articleSearchableFields = ["title", "excerpt", "category"];

// What the public lists return: everything a card needs, without the body
export const PUBLIC_ARTICLE_LIST_PROJECTION =
  "kind title slug excerpt category icon image publishedAt readMinutes isFeatured updatedAt";

export const MAX_PUBLIC_LIMIT = 50;

const WORDS_PER_MINUTE = 200;

export const readingMinutes = (content: string) =>
  Math.max(1, Math.ceil(content.split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE));
