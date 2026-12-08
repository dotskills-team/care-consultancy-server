export interface ILeaderMessage {
  designation: string; // e.g. "Chief Executive Officer (CEO)"
  name: string; // optional
  message: string; // plain text; a blank line starts a new paragraph
  image: string; // the person's photo, optional
  order: number; // ascending in public lists
  isPublished: boolean;
  isDeleted: boolean;
}
