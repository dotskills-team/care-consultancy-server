import { Types } from "mongoose";

export type MediaType = "image" | "document";

export interface IMedia {
  _id?: Types.ObjectId;
  type: MediaType;
  originalName: string;
  mimeType: string;
  size: number; // bytes of the stored file
  url: string; // relative to the API origin, e.g. /uploads/2026/11/<uuid>.webp
  thumbnailUrl?: string; // images only
  width?: number;
  height?: number;
  alt?: string;
  uploadedBy: Types.ObjectId;
}
