import { Types } from "mongoose";

export interface IScholarship {
  name: string;
  country: Types.ObjectId;
  levels: string[]; // from STUDY_LEVELS
  amount: string; // free text, e.g. "Up to 100% tuition" or "EUR 5,000 per year"
  provider: string; // who awards it, optional
  // A calendar day as "YYYY-MM-DD" (Bangladesh time); "" = no fixed deadline
  deadline: string;
  link: string; // the official page, optional
  order: number; // ascending in public lists
  isPublished: boolean;
  isDeleted: boolean;
}
