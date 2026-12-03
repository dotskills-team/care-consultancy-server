import { model, Schema } from "mongoose";
import { IIntakeEvent } from "./intakeEvent.interface";

const intakeEventSchema = new Schema<IIntakeEvent>(
  {
    title: { type: String, required: true, trim: true },
    countries: [{ type: Schema.Types.ObjectId, ref: "Country", required: true }],
    opensAt: { type: String, default: "" },
    deadline: { type: String, required: true },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

// Not unique by title: one intake can have different deadlines for different countries
intakeEventSchema.index({ isDeleted: 1, isPublished: 1, deadline: 1 });

export const IntakeEvent = model<IIntakeEvent>("IntakeEvent", intakeEventSchema);
