import { model, Schema } from "mongoose";
import { ILeaderMessage } from "./leaderMessage.interface";

const leaderMessageSchema = new Schema<ILeaderMessage>(
  {
    designation: { type: String, required: true, trim: true },
    name: { type: String, trim: true, default: "" },
    message: { type: String, required: true, trim: true },
    image: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

leaderMessageSchema.index({ isDeleted: 1, isPublished: 1, order: 1 });

export const LeaderMessage = model<ILeaderMessage>("LeaderMessage", leaderMessageSchema);
