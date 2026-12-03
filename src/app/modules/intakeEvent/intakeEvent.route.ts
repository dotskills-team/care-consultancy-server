import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { IntakeEventControllers } from "./intakeEvent.controller";
import { createIntakeEventZodSchema, updateIntakeEventZodSchema } from "./intakeEvent.validation";

const router = express.Router();

router.get("/admin", checkAuth("intakeEvent:read"), IntakeEventControllers.getAllIntakeEvents);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("intakeEvent:read"), IntakeEventControllers.getIntakeEventStats);
router.get("/admin/:id", checkAuth("intakeEvent:read"), IntakeEventControllers.getSingleIntakeEvent);

router.post(
  "/",
  checkAuth("intakeEvent:create"),
  validateRequest(createIntakeEventZodSchema),
  IntakeEventControllers.createIntakeEvent,
);
router.patch(
  "/:id",
  checkAuth("intakeEvent:update"),
  validateRequest(updateIntakeEventZodSchema),
  IntakeEventControllers.updateIntakeEvent,
);
router.delete("/:id", checkAuth("intakeEvent:delete"), IntakeEventControllers.deleteIntakeEvent);

// Public
router.get("/", IntakeEventControllers.getPublishedIntakeEvents);

export const intakeEventRoutes = router;
