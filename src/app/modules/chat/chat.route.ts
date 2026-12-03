import express from "express";
import { rateLimit } from "../../middlewares/rateLimit";
import { validateRequest } from "../../middlewares/validateRequest";
import { DAY_WINDOW_MS, MAX_PER_DAY, MAX_PER_MINUTE, MINUTE_WINDOW_MS } from "./chat.constants";
import { ChatControllers } from "./chat.controller";
import { chatZodSchema } from "./chat.validation";

const router = express.Router();

// Both routes are public
router.get("/status", ChatControllers.getStatus);
router.post(
  "/",
  rateLimit({
    windowMs: MINUTE_WINDOW_MS,
    max: MAX_PER_MINUTE,
    message: "You are sending messages too quickly. Please wait a minute.",
  }),
  rateLimit({
    windowMs: DAY_WINDOW_MS,
    max: MAX_PER_DAY,
    message: "You have reached today's chat limit. Please use the inquiry form or WhatsApp.",
  }),
  validateRequest(chatZodSchema),
  ChatControllers.sendMessage,
);

export const chatRoutes = router;
