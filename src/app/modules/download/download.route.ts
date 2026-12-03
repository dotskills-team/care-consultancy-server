import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { DownloadControllers } from "./download.controller";
import { createDownloadZodSchema, updateDownloadZodSchema } from "./download.validation";

const router = express.Router();

router.get("/admin", checkAuth("download:read"), DownloadControllers.getAllDownloads);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("download:read"), DownloadControllers.getDownloadStats);
router.get("/admin/:id", checkAuth("download:read"), DownloadControllers.getSingleDownload);

// Multipart with the fields as JSON in "data" and the document in "file" (required on
// create). upload runs after checkAuth so strangers' files are never read.
router.post(
  "/",
  checkAuth("download:create"),
  upload.single("file"),
  validateRequest(createDownloadZodSchema),
  DownloadControllers.createDownload,
);
router.patch(
  "/:id",
  checkAuth("download:update"),
  upload.single("file"),
  validateRequest(updateDownloadZodSchema),
  DownloadControllers.updateDownload,
);
router.delete("/:id", checkAuth("download:delete"), DownloadControllers.deleteDownload);

// Public
router.get("/", DownloadControllers.getPublishedDownloads);

export const downloadRoutes = router;
