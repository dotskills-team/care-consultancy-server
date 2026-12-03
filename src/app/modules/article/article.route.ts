import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { ArticleControllers } from "./article.controller";
import { createArticleZodSchema, updateArticleZodSchema } from "./article.validation";

const router = express.Router();

// Admin reads sit under /admin and must be registered before the public "/:slug"
router.get("/admin", checkAuth("article:read"), ArticleControllers.getAllArticles);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("article:read"), ArticleControllers.getArticleStats);
router.get("/admin/:id", checkAuth("article:read"), ArticleControllers.getSingleArticle);

// Create and update take JSON, or multipart with the fields as JSON in "data" and an
// optional "image" file. upload runs after checkAuth so strangers' files are never read.
router.post(
  "/",
  checkAuth("article:create"),
  upload.single("image"),
  validateRequest(createArticleZodSchema),
  ArticleControllers.createArticle,
);
router.patch(
  "/:id",
  checkAuth("article:update"),
  upload.single("image"),
  validateRequest(updateArticleZodSchema),
  ArticleControllers.updateArticle,
);
router.delete("/:id", checkAuth("article:delete"), ArticleControllers.deleteArticle);

// Public
router.get("/", ArticleControllers.getPublishedArticles);
router.get("/:slug", ArticleControllers.getPublishedArticleBySlug);

export const articleRoutes = router;
