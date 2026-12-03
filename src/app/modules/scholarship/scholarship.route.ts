import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { ScholarshipControllers } from "./scholarship.controller";
import { createScholarshipZodSchema, updateScholarshipZodSchema } from "./scholarship.validation";

const router = express.Router();

router.get("/admin", checkAuth("scholarship:read"), ScholarshipControllers.getAllScholarships);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("scholarship:read"), ScholarshipControllers.getScholarshipStats);
router.get("/admin/:id", checkAuth("scholarship:read"), ScholarshipControllers.getSingleScholarship);

router.post(
  "/",
  checkAuth("scholarship:create"),
  validateRequest(createScholarshipZodSchema),
  ScholarshipControllers.createScholarship,
);
router.patch(
  "/:id",
  checkAuth("scholarship:update"),
  validateRequest(updateScholarshipZodSchema),
  ScholarshipControllers.updateScholarship,
);
router.delete("/:id", checkAuth("scholarship:delete"), ScholarshipControllers.deleteScholarship);

// Public
router.get("/", ScholarshipControllers.getPublishedScholarships);

export const scholarshipRoutes = router;
