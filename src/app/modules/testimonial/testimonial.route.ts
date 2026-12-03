import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { TestimonialControllers } from "./testimonial.controller";
import { createTestimonialZodSchema, updateTestimonialZodSchema } from "./testimonial.validation";

const router = express.Router();

router.get("/admin", checkAuth("testimonial:read"), TestimonialControllers.getAllTestimonials);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("testimonial:read"), TestimonialControllers.getTestimonialStats);
router.get("/admin/:id", checkAuth("testimonial:read"), TestimonialControllers.getSingleTestimonial);

// Create and update take JSON, or multipart with the fields as JSON in "data" and an
// optional "image" file. upload runs after checkAuth so strangers' files are never read.
router.post(
  "/",
  checkAuth("testimonial:create"),
  upload.single("image"),
  validateRequest(createTestimonialZodSchema),
  TestimonialControllers.createTestimonial,
);
router.patch(
  "/:id",
  checkAuth("testimonial:update"),
  upload.single("image"),
  validateRequest(updateTestimonialZodSchema),
  TestimonialControllers.updateTestimonial,
);
router.delete("/:id", checkAuth("testimonial:delete"), TestimonialControllers.deleteTestimonial);

// Public
router.get("/", TestimonialControllers.getPublishedTestimonials);

export const testimonialRoutes = router;
