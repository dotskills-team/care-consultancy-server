import express from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import { FaqControllers } from "./faq.controller";
import { createFaqZodSchema, updateFaqZodSchema } from "./faq.validation";

const router = express.Router();

router.get("/admin", checkAuth("faq:read"), FaqControllers.getAllFaqs);
// Must be registered before "/admin/:id" or "stats" would be read as an id
router.get("/admin/stats", checkAuth("faq:read"), FaqControllers.getFaqStats);
router.get("/admin/:id", checkAuth("faq:read"), FaqControllers.getSingleFaq);

router.post("/", checkAuth("faq:create"), validateRequest(createFaqZodSchema), FaqControllers.createFaq);
router.patch("/:id", checkAuth("faq:update"), validateRequest(updateFaqZodSchema), FaqControllers.updateFaq);
router.delete("/:id", checkAuth("faq:delete"), FaqControllers.deleteFaq);

// Public
router.get("/", FaqControllers.getPublishedFaqs);

export const faqRoutes = router;
