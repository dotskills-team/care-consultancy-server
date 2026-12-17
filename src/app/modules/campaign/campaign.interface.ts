export interface ICampaign {
  title: string;
  badge: string; // optional
  text: string; // optional
  image: string; // optional
  highlights: string[];
  buttonLabel: string;
  buttonLink: string; // a path on the website ("/...") or an http(s) address
  autoCloseSeconds: number;
  repeatAfterMinutes: number; // before the same browser sees the popup again; 0 is every load
  startsOn: string; // "YYYY-MM-DD" Bangladesh day, or "" for at once
  endsOn: string; // last day shown, or "" for no end
  isPublished: boolean;
  isDeleted: boolean;
}
