import { ARTICLE_KINDS } from "./article.constants";

export type ArticleKind = (typeof ARTICLE_KINDS)[number];

export interface IArticle {
  kind: ArticleKind;
  title: string;
  slug: string;
  excerpt: string;
  content: string; // plain text, never HTML
  category: string; // shown as the topic or category label
  icon: string; // guides: a lucide-react icon name
  image: string; // blog posts: cover image
  publishedAt: string; // "YYYY-MM-DD"; set on first publish if left empty
  readMinutes: number; // worked out from the content
  order: number; // guides: ascending
  isFeatured: boolean; // blog posts: shown first, as the large card
  isPublished: boolean;
  isDeleted: boolean;
}
