import { Types } from "mongoose";
import { INTAKE_MONTHS, STUDY_LEVELS, UNIVERSITY_TYPES } from "./university.constants";

export interface IUniversity {
  name: string;
  slug: string; // used in the public URL: /universities/<slug>
  country: Types.ObjectId;
  city: string;
  type: (typeof UNIVERSITY_TYPES)[number]; // shown as a badge
  intro: string;
  website: string; // "" or an http(s) URL
  image: string; // "/uploads/..." (media library)
  levels: (typeof STUDY_LEVELS)[number][];
  subjects: string[];
  ielts: number | null; // minimum overall band; null = not known yet
  tuitionFee: number | null; // lowest yearly fee in EUR, used by the fee filter
  feeNote: string;
  intakes: (typeof INTAKE_MONTHS)[number][];
  order: number; // ascending in public lists
  isFeatured: boolean;
  isPublished: boolean;
  isDeleted: boolean;
}
