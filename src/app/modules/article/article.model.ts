import { Model, model, Schema } from "mongoose";
import { slugify } from "../../utils/slugify";
import { ARTICLE_KINDS, RESERVED_SLUGS } from "./article.constants";
import { IArticle } from "./article.interface";

const articleSchema = new Schema<IArticle>(
  {
    kind: { type: String, enum: ARTICLE_KINDS, required: true, immutable: true },
    title: { type: String, required: true, trim: true },
    // Generated from the title below and never changed, so published URLs keep working
    slug: { type: String, required: true, immutable: true },
    excerpt: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: "" },
    icon: { type: String, trim: true, default: "" },
    image: { type: String, trim: true, default: "" },
    publishedAt: { type: String, default: "" },
    readMinutes: { type: Number, default: 1 },
    order: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Unique among live records only. Guides and posts share one URL space.
articleSchema.index({ slug: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
articleSchema.index({ isDeleted: 1, isPublished: 1, kind: 1, publishedAt: -1 });

// New documents only; any slug passed in is replaced. If the slug is reserved or used by
// a live article, a number is added: "title-2", "title-3", ...
articleSchema.pre("validate", async function () {
  if (!this.isNew || !this.title) return;

  const base = slugify(this.title);
  if (!base) {
    this.invalidate("title", "Title must contain English letters or numbers to make the page URL");
    return;
  }

  const articles = this.constructor as Model<IArticle>;
  let slug = base;
  for (
    let n = 2;
    RESERVED_SLUGS.includes(slug) || (await articles.exists({ slug, isDeleted: false }));
    n++
  ) {
    slug = `${base}-${n}`;
  }
  this.slug = slug;
});

export const Article = model<IArticle>("Article", articleSchema);
