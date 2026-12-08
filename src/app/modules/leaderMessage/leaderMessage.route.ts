import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { LeaderMessageControllers } from "./leaderMessage.controller";
import { createLeaderMessageZodSchema, updateLeaderMessageZodSchema } from "./leaderMessage.validation";

const router = express.Router();

// Uses the team permissions, so existing roles need no change
router.get("/admin", checkAuth("teamMember:read"), LeaderMessageControllers.getAllLeaderMessages);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("teamMember:read"), LeaderMessageControllers.getLeaderMessageStats);
router.get("/admin/:id", checkAuth("teamMember:read"), LeaderMessageControllers.getSingleLeaderMessage);

// Create and update take JSON, or multipart with the fields as JSON in "data" and an
// optional "image" file. upload runs after checkAuth so strangers' files are never read.
router.post(
  "/",
  checkAuth("teamMember:create"),
  upload.single("image"),
  validateRequest(createLeaderMessageZodSchema),
  LeaderMessageControllers.createLeaderMessage,
);
router.patch(
  "/:id",
  checkAuth("teamMember:update"),
  upload.single("image"),
  validateRequest(updateLeaderMessageZodSchema),
  LeaderMessageControllers.updateLeaderMessage,
);
router.delete("/:id", checkAuth("teamMember:delete"), LeaderMessageControllers.deleteLeaderMessage);

// Public
router.get("/", LeaderMessageControllers.getPublishedLeaderMessages);

export const leaderMessageRoutes = router;
