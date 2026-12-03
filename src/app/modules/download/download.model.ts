import { model, Schema } from "mongoose";
import { IDownload } from "./download.interface";

const downloadSchema = new Schema<IDownload>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    fileUrl: { type: String, required: true },
    fileType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Unique among live records only
downloadSchema.index(
  { title: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false }, collation: { locale: "en", strength: 2 } },
);
downloadSchema.index({ isDeleted: 1, isPublished: 1, order: 1 });

export const Download = model<IDownload>("Download", downloadSchema);
