import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { PartnerControllers } from "./partner.controller";
import { createPartnerZodSchema, updatePartnerZodSchema } from "./partner.validation";

const router = express.Router();

router.get("/admin", checkAuth("partner:read"), PartnerControllers.getAllPartners);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("partner:read"), PartnerControllers.getPartnerStats);
router.get("/admin/:id", checkAuth("partner:read"), PartnerControllers.getSinglePartner);

// Create and update take JSON, or multipart with the fields as JSON in "data" and an
// optional "image" file. upload runs after checkAuth so strangers' files are never read.
router.post(
  "/",
  checkAuth("partner:create"),
  upload.single("image"),
  validateRequest(createPartnerZodSchema),
  PartnerControllers.createPartner,
);
router.patch(
  "/:id",
  checkAuth("partner:update"),
  upload.single("image"),
  validateRequest(updatePartnerZodSchema),
  PartnerControllers.updatePartner,
);
router.delete("/:id", checkAuth("partner:delete"), PartnerControllers.deletePartner);

// Public
router.get("/", PartnerControllers.getPublishedPartners);

export const partnerRoutes = router;
