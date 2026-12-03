export interface ITestimonial {
  name: string;
  course: string; // what and where they study, e.g. "MSc in Data Science, Sweden"
  quote: string;
  image: string; // the student's photo, optional
  order: number; // ascending in public lists
  isPublished: boolean;
  isDeleted: boolean;
}
