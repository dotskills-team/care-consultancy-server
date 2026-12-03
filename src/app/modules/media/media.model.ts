import { model, Schema } from "mongoose";
import { IMedia } from "./media.interface";

const mediaSchema = new Schema<IMedia>(
  {
    type: { type: String, enum: ["image", "document"], required: true, index: true },
    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true, unique: true },
    thumbnailUrl: { type: String },
    width: { type: Number },
    height: { type: Number },
    alt: { type: String, trim: true, default: "" },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, versionKey: false },
);

export const Media = model<IMedia>("Media", mediaSchema);
