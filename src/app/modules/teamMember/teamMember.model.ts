import { model, Schema } from "mongoose";
import { ITeamMember } from "./teamMember.interface";

const teamMemberSchema = new Schema<ITeamMember>(
  {
    // Not unique: two people can share a name
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    image: { type: String, trim: true, default: "" },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
);

teamMemberSchema.index({ isDeleted: 1, isPublished: 1, order: 1 });

export const TeamMember = model<ITeamMember>("TeamMember", teamMemberSchema);
