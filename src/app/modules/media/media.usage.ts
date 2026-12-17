// Which content records point at a library file. Records store the file's URL, not the
// media id, so this matches on the URL. A new content module that stores one MUST be
// added here, or its files can be deleted while the website still shows them.
import { Model } from "mongoose";
import { Article } from "../article/article.model";
import { Campaign } from "../campaign/campaign.model";
import { Country } from "../country/country.model";
import { Download } from "../download/download.model";
import { LeaderMessage } from "../leaderMessage/leaderMessage.model";
import { Partner } from "../partner/partner.model";
import { TeamMember } from "../teamMember/teamMember.model";
import { Testimonial } from "../testimonial/testimonial.model";
import { University } from "../university/university.model";

interface Source {
  type: string;
  // The models have different document types; only these two fields are read
  model: Model<any>;
  urlField: string;
  nameField: string;
}

const sources: Source[] = [
  { type: "Article", model: Article, urlField: "image", nameField: "title" },
  { type: "Country", model: Country, urlField: "image", nameField: "name" },
  { type: "University", model: University, urlField: "image", nameField: "name" },
  { type: "Download", model: Download, urlField: "fileUrl", nameField: "title" },
  { type: "Testimonial", model: Testimonial, urlField: "image", nameField: "name" },
  { type: "Team member", model: TeamMember, urlField: "image", nameField: "name" },
  { type: "Partner", model: Partner, urlField: "image", nameField: "name" },
  { type: "Campaign", model: Campaign, urlField: "image", nameField: "title" },
  { type: "Leadership message", model: LeaderMessage, urlField: "image", nameField: "designation" },
];

// Deleted records are not shown anywhere, so they do not hold on to a file. Drafts do.
const live = { isDeleted: { $ne: true } };

export interface MediaUsage {
  type: string;
  name: string;
}

export const findMediaUsage = async (url: string): Promise<MediaUsage[]> => {
  const found = await Promise.all(
    sources.map(async ({ type, model, urlField, nameField }) => {
      const records = await model
        .find({ ...live, [urlField]: url })
        .select(nameField)
        .lean<Record<string, unknown>[]>();
      return records.map((record) => ({ type, name: String(record[nameField] ?? "") }));
    }),
  );
  return found.flat();
};

export const getUsedUrls = async (): Promise<string[]> => {
  const urls = await Promise.all(
    sources.map(({ model, urlField }) => model.distinct(urlField, live)),
  );
  return urls.flat().filter((url): url is string => typeof url === "string" && url !== "");
};
