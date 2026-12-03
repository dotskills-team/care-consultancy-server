import { model, Schema } from "mongoose";
import { SERVICE_PROVIDERS } from "./service.constants";
import { IService } from "./service.interface";

const serviceSchema = new Schema<IService>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    deliveredBy: { type: String, enum: SERVICE_PROVIDERS, required: true },
    icon: { type: String, trim: true, default: "" },
    homeIcon: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Unique among live records only
serviceSchema.index(
  { title: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false }, collation: { locale: "en", strength: 2 } },
);
serviceSchema.index({ isDeleted: 1, isPublished: 1, order: 1 });

export const Service = model<IService>("Service", serviceSchema);
