export interface ICountry {
  name: string;
  slug: string; // used in the public URL: /destinations/<slug>
  code: string; // ISO 3166-1 alpha-2, lower case (for the flag)
  continent: string; // a Continent slug; "" until an admin picks one
  intro: string;
  image: string; // "/uploads/..." (media library) or "/images/..." (frontend public folder)
  tuition: string;
  visa: string;
  workRules: string;
  intakes: string[];
  highlights: string[]; // "Why study here" points
  order: number; // ascending in public lists
  isFeatured: boolean;
  isPublished: boolean;
  isDeleted: boolean;
}
