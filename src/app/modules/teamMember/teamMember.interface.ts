export interface ITeamMember {
  name: string;
  role: string; // job title, e.g. "Head of Counselling" (not an access role)
  image: string; // the member's photo, optional
  order: number; // ascending in public lists
  isPublished: boolean;
  isDeleted: boolean;
}
