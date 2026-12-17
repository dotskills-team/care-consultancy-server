import { model, Schema } from "mongoose";
import { DEFAULT_AUTO_CLOSE_SECONDS, DEFAULT_REPEAT_AFTER_MINUTES } from "./campaign.constants";
import { ICampaign } from "./campaign.interface";

const campaignSchema = new Schema<ICampaign>(
  {
    title: { type: String, required: true, trim: true },
    badge: { type: String, trim: true, default: "" },
    text: { type: String, trim: true, default: "" },
    image: { type: String, trim: true, default: "" },
    highlights: [{ type: String, trim: true }],
    buttonLabel: { type: String, required: true, trim: true },
    buttonLink: { type: String, required: true, trim: true },
    autoCloseSeconds: { type: Number, default: DEFAULT_AUTO_CLOSE_SECONDS },
    repeatAfterMinutes: { type: Number, default: DEFAULT_REPEAT_AFTER_MINUTES },
    startsOn: { type: String, default: "" },
    endsOn: { type: String, default: "" },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

campaignSchema.index({ isDeleted: 1, isPublished: 1 });

export const Campaign = model<ICampaign>("Campaign", campaignSchema);
