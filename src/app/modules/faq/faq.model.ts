import { model, Schema } from "mongoose";
import { IFaq } from "./faq.interface";

const faqSchema = new Schema<IFaq>(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Unique among live records only
faqSchema.index(
  { question: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false }, collation: { locale: "en", strength: 2 } },
);
faqSchema.index({ isDeleted: 1, isPublished: 1, order: 1 });

export const Faq = model<IFaq>("Faq", faqSchema);
