import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { rateLimit } from "../../middlewares/rateLimit";
import { validateRequest } from "../../middlewares/validateRequest";
import { SUBMIT_MAX_PER_WINDOW, SUBMIT_WINDOW_MS } from "./inquiry.constants";
import { InquiryControllers } from "./inquiry.controller";
import {
  addNoteZodSchema,
  assignInquiryZodSchema,
  createInquiryZodSchema,
  updateStatusZodSchema,
} from "./inquiry.validation";

const router = express.Router();

// The only public route
router.post(
  "/",
  rateLimit({
    windowMs: SUBMIT_WINDOW_MS,
    max: SUBMIT_MAX_PER_WINDOW,
    message: "Too many inquiries from your network. Please try again in a few minutes or call us.",
  }),
  validateRequest(createInquiryZodSchema),
  InquiryControllers.submitInquiry,
);

// Everything below holds personal data, so every route needs a permission.
// The fixed paths must stay above "/:id".
router.get("/", checkAuth("inquiry:read"), InquiryControllers.getAllInquiries);
router.get("/stats", checkAuth("inquiry:read"), InquiryControllers.getInquiryStats);
router.get("/dashboard", checkAuth("inquiry:read"), InquiryControllers.getDashboard);
router.get("/export", checkAuth("inquiry:export"), InquiryControllers.exportInquiries);
router.get("/assignees", checkAuth("inquiry:assign"), InquiryControllers.getAssignees);

router.get("/:id", checkAuth("inquiry:read"), InquiryControllers.getSingleInquiry);
router.patch("/:id", checkAuth("inquiry:update"), validateRequest(updateStatusZodSchema), InquiryControllers.updateStatus);
router.patch("/:id/assign", checkAuth("inquiry:assign"), validateRequest(assignInquiryZodSchema), InquiryControllers.assignInquiry);
router.post("/:id/notes", checkAuth("inquiry:update"), validateRequest(addNoteZodSchema), InquiryControllers.addNote);
router.delete("/:id", checkAuth("inquiry:delete"), InquiryControllers.deleteInquiry);

export const inquiryRoutes = router;
