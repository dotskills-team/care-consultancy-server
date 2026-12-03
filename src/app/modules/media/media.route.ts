import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { upload } from "../../middlewares/upload";
import { validateRequest } from "../../middlewares/validateRequest";
import { MAX_FILES_PER_UPLOAD } from "./media.constants";
import { MediaControllers } from "./media.controller";
import { updateMediaZodSchema, uploadMediaZodSchema } from "./media.validation";

const router = express.Router();

// checkAuth comes first so unauthenticated requests are rejected before any file is read
router.post(
  "/",
  checkAuth("media:create"),
  upload.array("files", MAX_FILES_PER_UPLOAD),
  validateRequest(uploadMediaZodSchema),
  MediaControllers.uploadMedia,
);
router.get("/", checkAuth("media:read"), MediaControllers.getAllMedia);
// Must be registered before "/:id" or "stats" would be read as an id
router.get("/stats", checkAuth("media:read"), MediaControllers.getMediaStats);
router.get("/:id", checkAuth("media:read"), MediaControllers.getSingleMedia);
router.patch("/:id", checkAuth("media:update"), validateRequest(updateMediaZodSchema), MediaControllers.updateMedia);
router.delete("/:id", checkAuth("media:delete"), MediaControllers.deleteMedia);

export const mediaRoutes = router;
