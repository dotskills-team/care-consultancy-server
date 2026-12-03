import { model, Schema } from "mongoose";
import { PROGRAM_KINDS } from "./program.constants";
import { IProgram } from "./program.interface";

const programSchema = new Schema<IProgram>(
  {
    kind: { type: String, enum: PROGRAM_KINDS, required: true, immutable: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    subjects: { type: [String], default: [] },
    icon: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Unique among live records only; a level and a subject category may share a name
programSchema.index(
  { name: 1, kind: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false }, collation: { locale: "en", strength: 2 } },
);
programSchema.index({ isDeleted: 1, isPublished: 1, kind: 1, order: 1 });

export const Program = model<IProgram>("Program", programSchema);
