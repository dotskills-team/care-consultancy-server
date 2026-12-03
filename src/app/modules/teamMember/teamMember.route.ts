import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { TeamMemberControllers } from "./teamMember.controller";
import { createTeamMemberZodSchema, updateTeamMemberZodSchema } from "./teamMember.validation";

const router = express.Router();

router.get("/admin", checkAuth("teamMember:read"), TeamMemberControllers.getAllTeamMembers);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("teamMember:read"), TeamMemberControllers.getTeamMemberStats);
router.get("/admin/:id", checkAuth("teamMember:read"), TeamMemberControllers.getSingleTeamMember);

// Create and update take JSON, or multipart with the fields as JSON in "data" and an
// optional "image" file. upload runs after checkAuth so strangers' files are never read.
router.post(
  "/",
  checkAuth("teamMember:create"),
  upload.single("image"),
  validateRequest(createTeamMemberZodSchema),
  TeamMemberControllers.createTeamMember,
);
router.patch(
  "/:id",
  checkAuth("teamMember:update"),
  upload.single("image"),
  validateRequest(updateTeamMemberZodSchema),
  TeamMemberControllers.updateTeamMember,
);
router.delete("/:id", checkAuth("teamMember:delete"), TeamMemberControllers.deleteTeamMember);

// Public
router.get("/", TeamMemberControllers.getPublishedTeamMembers);

export const teamMemberRoutes = router;
