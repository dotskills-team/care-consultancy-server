import httpStatus from "http-status-codes";
import AppError from "../../errorHelpers/appError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { bdDay } from "../intakeEvent/intakeEvent.constants";
import { saveWithImage } from "../media/media.attach";
import {
  ARTICLE_KINDS,
  articleSearchableFields,
  MAX_PUBLIC_LIMIT,
  PUBLIC_ARTICLE_LIST_PROJECTION,
  readingMinutes,
} from "./article.constants";
import { ArticleKind, IArticle } from "./article.interface";
import { Article } from "./article.model";

const notFound = () => new AppError(httpStatus.NOT_FOUND, "Article not found");

// ---- Public: published, non-deleted records only ----

// Built field by field: nothing else from the query string reaches the database
const getPublishedArticles = async (query: Record<string, string>) => {
  const kind: ArticleKind = ARTICLE_KINDS.includes(query.kind as ArticleKind)
    ? (query.kind as ArticleKind)
    : "blog";
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const limit = Math.min(MAX_PUBLIC_LIMIT, Math.max(1, Math.floor(Number(query.limit)) || 10));
  const filter = { kind, isDeleted: false, isPublished: true };

  const sort: Record<string, 1 | -1> =
    kind === "guide" ? { order: 1, title: 1 } : { isFeatured: -1, publishedAt: -1, createdAt: -1 };

  const [data, total] = await Promise.all([
    Article.find(filter)
      .select(PUBLIC_ARTICLE_LIST_PROJECTION)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Article.countDocuments(filter),
  ]);
  return { data, meta: { page, limit, total, totalPage: Math.ceil(total / limit) } };
};

const getPublishedArticleBySlug = async (slug: string) => {
  const article = await Article.findOne({ slug, isDeleted: false, isPublished: true }).select(
    `${PUBLIC_ARTICLE_LIST_PROJECTION} content`,
  );
  if (!article) throw notFound();
  return article;
};

// ---- Admin ----

const getAllArticles = async (query: Record<string, string>) => {
  // The query string must not be able to bring deleted records back
  const { isDeleted: _, ...safeQuery } = query;
  const qb = new QueryBuilder(Article.find({ isDeleted: false }), safeQuery)
    .filter()
    .search(articleSearchableFields)
    .sort()
    .fields()
    .paginate();

  const [data, meta] = await Promise.all([qb.build(), qb.getMeta()]);
  return { data, meta };
};

const getArticleStats = async () => {
  const live = { isDeleted: false };
  const [total, published, guides, posts] = await Promise.all([
    Article.countDocuments(live),
    Article.countDocuments({ ...live, isPublished: true }),
    Article.countDocuments({ ...live, kind: "guide" }),
    Article.countDocuments({ ...live, kind: "blog" }),
  ]);
  return { total, published, draft: total - published, guides, posts };
};

const getSingleArticle = async (id: string) => {
  const article = await Article.findOne({ _id: id, isDeleted: false });
  if (!article) throw notFound();
  return article;
};

const createArticle = async (
  payload: Partial<IArticle>,
  userId: string,
  file?: Express.Multer.File,
) => {
  // Without a position, the new article goes to the end of its kind
  let order = payload.order;
  if (order === undefined) {
    const last = await Article.findOne({ kind: payload.kind, isDeleted: false })
      .sort({ order: -1 })
      .select("order");
    order = (last?.order ?? 0) + 1;
  }

  const article = await saveWithImage(file, payload.title as string, userId, (image) =>
    Article.create({
      ...payload, // the model adds the slug
      order,
      readMinutes: readingMinutes(payload.content as string),
      publishedAt: payload.publishedAt || (payload.isPublished ? bdDay() : ""),
      ...(image ? { image } : {}),
    }),
  );
  await revalidateFrontend(["resources"]);
  return article;
};

// Renaming does not change the slug, so published URLs keep working.
// A replaced image stays in the media library, where it can be deleted.
const updateArticle = async (
  id: string,
  payload: Partial<IArticle>,
  userId: string,
  file?: Express.Multer.File,
) => {
  const existing = await getSingleArticle(id);
  const isPublished = payload.isPublished ?? existing.isPublished;
  const publishedAt = payload.publishedAt ?? existing.publishedAt;

  const article = await saveWithImage(file, payload.title ?? existing.title, userId, async (image) => {
    const updated = await Article.findOneAndUpdate(
      { _id: id, isDeleted: false },
      {
        ...payload,
        ...(payload.content ? { readMinutes: readingMinutes(payload.content) } : {}),
        publishedAt: publishedAt || (isPublished ? bdDay() : ""),
        ...(image ? { image } : {}),
      },
      { new: true, runValidators: true },
    );
    if (!updated) throw notFound();
    return updated;
  });
  await revalidateFrontend(["resources"]);
  return article;
};

const deleteArticle = async (id: string) => {
  const article = await Article.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true, isPublished: false },
    { new: true },
  );
  if (!article) throw notFound();
  await revalidateFrontend(["resources"]);
  return article;
};

export const ArticleServices = {
  getPublishedArticles,
  getPublishedArticleBySlug,
  getAllArticles,
  getArticleStats,
  getSingleArticle,
  createArticle,
  updateArticle,
  deleteArticle,
};
