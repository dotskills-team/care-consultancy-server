import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { CampaignControllers } from "./campaign.controller";
import { createCampaignZodSchema, updateCampaignZodSchema } from "./campaign.validation";

const router = express.Router();

router.get("/admin", checkAuth("campaign:read"), CampaignControllers.getAllCampaigns);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("campaign:read"), CampaignControllers.getCampaignStats);
router.get("/admin/:id", checkAuth("campaign:read"), CampaignControllers.getSingleCampaign);

// Create and update take JSON, or multipart with the fields as JSON in "data" and an
// optional "image" file. upload runs after checkAuth so strangers' files are never read.
router.post(
  "/",
  checkAuth("campaign:create"),
  upload.single("image"),
  validateRequest(createCampaignZodSchema),
  CampaignControllers.createCampaign,
);
router.patch(
  "/:id",
  checkAuth("campaign:update"),
  upload.single("image"),
  validateRequest(updateCampaignZodSchema),
  CampaignControllers.updateCampaign,
);
router.delete("/:id", checkAuth("campaign:delete"), CampaignControllers.deleteCampaign);

// Public
router.get("/", CampaignControllers.getActiveCampaign);

export const campaignRoutes = router;
