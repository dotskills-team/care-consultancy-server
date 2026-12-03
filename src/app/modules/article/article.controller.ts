import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ArticleServices } from "./article.service";

const ok = <T>(res: Response, message: string, data: T) =>
  sendResponse(res, { statusCode: httpStatus.OK, success: true, message, data });

const getPublishedArticles = catchAsync(async (req: Request, res: Response) => {
  const result = await ArticleServices.getPublishedArticles(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Articles retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getPublishedArticleBySlug = catchAsync(async (req: Request, res: Response) => {
  const data = await ArticleServices.getPublishedArticleBySlug(req.params.slug as string);
  ok(res, "Article retrieved successfully", data);
});

const getAllArticles = catchAsync(async (req: Request, res: Response) => {
  const result = await ArticleServices.getAllArticles(req.query as Record<string, string>);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Articles retrieved successfully",
    data: result.data,
    meta: result.meta,
  });
});

const getArticleStats = catchAsync(async (_req: Request, res: Response) => {
  ok(res, "Article stats retrieved successfully", await ArticleServices.getArticleStats());
});

const getSingleArticle = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Article retrieved successfully", await ArticleServices.getSingleArticle(req.params.id as string));
});

const createArticle = catchAsync(async (req: Request, res: Response) => {
  const data = await ArticleServices.createArticle(req.body, req.user.userId, req.file);
  sendResponse(res, { statusCode: httpStatus.CREATED, success: true, message: "Article created successfully", data });
});

const updateArticle = catchAsync(async (req: Request, res: Response) => {
  const data = await ArticleServices.updateArticle(req.params.id as string, req.body, req.user.userId, req.file);
  ok(res, "Article updated successfully", data);
});

const deleteArticle = catchAsync(async (req: Request, res: Response) => {
  ok(res, "Article deleted successfully", await ArticleServices.deleteArticle(req.params.id as string));
});

export const ArticleControllers = {
  getPublishedArticles,
  getPublishedArticleBySlug,
  getAllArticles,
  getArticleStats,
  getSingleArticle,
  createArticle,
  updateArticle,
  deleteArticle,
};
