export interface IPartner {
  name: string;
  image: string; // the logo, optional: without one the website shows the name
  website: string; // optional
  order: number; // ascending in public lists
  isPublished: boolean;
  isDeleted: boolean;
}
