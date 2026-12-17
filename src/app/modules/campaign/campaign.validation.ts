import { z } from "zod";
import { dayField } from "../intakeEvent/intakeEvent.validation";
import { libraryImageField } from "../media/media.fields";
import {
  MAX_AUTO_CLOSE_SECONDS,
  MAX_HIGHLIGHTS,
  MAX_REPEAT_AFTER_MINUTES,
  MIN_AUTO_CLOSE_SECONDS,
} from "./campaign.constants";

// The link ends up in an href on the public site, so only a path on the website or an
// http(s) address is allowed. "//host" and "/\host" would leave the site, and are refused.
const buttonLink = z
  .string()
  .trim()
  .max(300)
  .regex(/^(\/(?![/\\])\S*|https?:\/\/\S+)$/i, "Use a path such as /universities, or a full web address");

// No defaults here: the model supplies them, and updates must not reset omitted fields.
const fields = {
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(80),
  badge: z.string().trim().max(40),
  text: z.string().trim().max(250),
  image: libraryImageField,
  highlights: z.array(z.string().trim().min(1).max(30)).max(MAX_HIGHLIGHTS),
  buttonLabel: z.string().trim().min(2, "Button text must be at least 2 characters").max(40),
  buttonLink,
  autoCloseSeconds: z.number().int().min(MIN_AUTO_CLOSE_SECONDS).max(MAX_AUTO_CLOSE_SECONDS),
  repeatAfterMinutes: z.number().int().min(0).max(MAX_REPEAT_AFTER_MINUTES),
  startsOn: z.union([z.literal(""), dayField]),
  endsOn: z.union([z.literal(""), dayField]),
  isPublished: z.boolean(),
};

export const createCampaignZodSchema = z
  .object(fields)
  .partial()
  .required({ title: true, buttonLabel: true, buttonLink: true });

export const updateCampaignZodSchema = z.object(fields).partial();
