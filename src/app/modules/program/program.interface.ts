import { PROGRAM_KINDS } from "./program.constants";

export interface IProgram {
  kind: (typeof PROGRAM_KINDS)[number]; // a study level or a subject category; never changes
  name: string;
  description: string; // study levels only: the short line under the name
  subjects: string[]; // study levels only: shown as tags
  icon: string; // subject categories only: an emoji
  order: number; // ascending within its kind
  isPublished: boolean;
  isDeleted: boolean;
}
