import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { CountryControllers } from "./country.controller";
import { createCountryZodSchema, updateCountryZodSchema } from "./country.validation";

const router = express.Router();

// Admin reads sit under /admin and must be registered before the public "/:slug"
router.get("/admin", checkAuth("country:read"), CountryControllers.getAllCountries);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("country:read"), CountryControllers.getCountryStats);
router.get("/admin/:id",checkAuth("country:read"), CountryControllers.getSingleCountry);

// Create and update take JSON, or multipart with the fields as JSON in "data" and an
// optional "image" file. upload runs after checkAuth so strangers' files are never read.
router.post(
  "/",
  checkAuth("country:create"),
  upload.single("image"),
  validateRequest(createCountryZodSchema),
  CountryControllers.createCountry,
);
router.patch(
  "/:id",
  checkAuth("country:update"),
  upload.single("image"),
  validateRequest(updateCountryZodSchema),
  CountryControllers.updateCountry,
);
router.delete("/:id", checkAuth("country:delete"), CountryControllers.deleteCountry);

// Public
router.get("/", CountryControllers.getPublishedCountries);
router.get("/:slug", CountryControllers.getPublishedCountryBySlug);

export const countryRoutes = router;
