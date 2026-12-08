export interface IContinent {
  name: string;
  slug: string; // stored on countries (Country.continent) and used in /destinations?continent=<slug>
  emoji: string; // shown in the Destinations menu and filter chips; "" for none
  order: number; // ascending in lists
  isDeleted: boolean;
}
