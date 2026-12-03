import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { UniversityControllers } from "./university.controller";
import {
  createUniversityZodSchema,
  importUniversitiesZodSchema,
  updateUniversityZodSchema,
} from "./university.validation";

const router = express.Router();

// Admin reads sit under /admin and must be registered before the public "/:slug"
router.get("/admin", checkAuth("university:read"), UniversityControllers.getAllUniversities);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("university:read"), UniversityControllers.getUniversityStats);
router.get("/admin/:id", checkAuth("university:read"), UniversityControllers.getSingleUniversity);

// Create and update take JSON, or multipart with the fields as JSON in "data" and an
// optional "image" file. upload runs after checkAuth so strangers' files are never read.
router.post(
  "/",
  checkAuth("university:create"),
  upload.single("image"),
  validateRequest(createUniversityZodSchema),
  UniversityControllers.createUniversity,
);
// A CSV can both add and change records, so it needs both permissions. checkAuth passes with
// any one of its arguments, hence two calls.
router.post(
  "/import",
  checkAuth("university:create"),
  checkAuth("university:update"),
  validateRequest(importUniversitiesZodSchema),
  UniversityControllers.importUniversities,
);
router.patch(
  "/:id",
  checkAuth("university:update"),
  upload.single("image"),
  validateRequest(updateUniversityZodSchema),
  UniversityControllers.updateUniversity,
);
router.delete("/:id", checkAuth("university:delete"), UniversityControllers.deleteUniversity);

// Public
router.get("/", UniversityControllers.getPublishedUniversities);
router.get("/filters", UniversityControllers.getFilterOptions);
router.get("/:slug", UniversityControllers.getPublishedUniversityBySlug);

export const universityRoutes = router;
