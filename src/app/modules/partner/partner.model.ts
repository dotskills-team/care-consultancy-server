import { model, Schema } from "mongoose";
import { IPartner } from "./partner.interface";

const partnerSchema = new Schema<IPartner>(
  {
    name: { type: String, required: true, trim: true },
    image: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Unique among live records only
partnerSchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false }, collation: { locale: "en", strength: 2 } },
);
partnerSchema.index({ isDeleted: 1, isPublished: 1, order: 1 });

export const Partner = model<IPartner>("Partner", partnerSchema);
