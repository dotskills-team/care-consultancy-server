export interface IFaq {
  question: string;
  answer: string;
  order: number; // ascending in public lists
  isPublished: boolean;
  isDeleted: boolean;
}
