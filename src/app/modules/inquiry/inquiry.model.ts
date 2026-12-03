import { model, Schema } from "mongoose";
import { INQUIRY_STATUSES } from "./inquiry.constants";
import { IInquiry, IInquiryNote } from "./inquiry.interface";

const noteSchema = new Schema<IInquiryNote>(
  {
    text: { type: String, required: true, trim: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

const text = { type: String, trim: true, default: "" };

const inquirySchema = new Schema<IInquiry>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { ...text, lowercase: true },
    countries: { type: [String], default: [] },
    level: text,
    subject: text,
    education: text,
    english: text,
    intake: text,
    message: text,
    source: text,
    consentAt: { type: Date, required: true },
    status: { type: String, enum: INQUIRY_STATUSES, default: "New" },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", default: null },
    notes: { type: [noteSchema], default: [] },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

inquirySchema.index({ isDeleted: 1, createdAt: -1 });
inquirySchema.index({ isDeleted: 1, status: 1, createdAt: -1 });
inquirySchema.index({ assignedTo: 1, createdAt: -1 });
inquirySchema.index({ phone: 1, createdAt: -1 });

export const Inquiry = model<IInquiry>("Inquiry", inquirySchema);
