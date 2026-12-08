import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { ContinentControllers } from "./continent.controller";
import { createContinentZodSchema, updateContinentZodSchema } from "./continent.validation";

const router = express.Router();

// Continents are part of managing countries, so they use the country permissions
// (existing roles need no new permission). JSON only.
router.get("/admin", checkAuth("country:read"), ContinentControllers.getAdminContinents);
router.post("/", checkAuth("country:create"), validateRequest(createContinentZodSchema), ContinentControllers.createContinent);
router.patch("/:id", checkAuth("country:update"), validateRequest(updateContinentZodSchema), ContinentControllers.updateContinent);
router.delete("/:id", checkAuth("country:delete"), ContinentControllers.deleteContinent);

// Public
router.get("/", ContinentControllers.getContinents);

export const continentRoutes = router;
