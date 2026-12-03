import { Types } from "mongoose";

export interface IIntakeEvent {
  title: string; // e.g. "Autumn 2027 (September)"
  countries: Types.ObjectId[];
  // Calendar days as "YYYY-MM-DD" (Bangladesh time), so they compare as strings
  opensAt: string; // "" = applications are already open
  deadline: string;
  isPublished: boolean;
  isDeleted: boolean;
}
