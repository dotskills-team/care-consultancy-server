import { SERVICE_PROVIDERS } from "./service.constants";

export interface IService {
  title: string;
  description: string;
  deliveredBy: (typeof SERVICE_PROVIDERS)[number];
  icon: string; // an emoji, used on the /services page
  homeIcon: string; // a lucide-react icon name, used on the home page
  order: number; // ascending in public lists
  isFeatured: boolean; // shown on the home page
  isPublished: boolean;
  isDeleted: boolean;
}
