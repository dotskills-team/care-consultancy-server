import { model, Schema } from "mongoose";
import { STUDY_LEVELS } from "../university/university.constants";
import { IScholarship } from "./scholarship.interface";

const scholarshipSchema = new Schema<IScholarship>(
  {
    // Not unique: different countries can have awards with the same name
    name: { type: String, required: true, trim: true },
    country: { type: Schema.Types.ObjectId, ref: "Country", required: true },
    levels: [{ type: String, enum: STUDY_LEVELS }],
    amount: { type: String, required: true, trim: true },
    provider: { type: String, trim: true, default: "" },
    deadline: { type: String, default: "" },
    link: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

scholarshipSchema.index({ isDeleted: 1, isPublished: 1, order: 1 });

export const Scholarship = model<IScholarship>("Scholarship", scholarshipSchema);
