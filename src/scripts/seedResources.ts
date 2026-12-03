/* eslint-disable no-console */
import mongoose from "mongoose";
import { envVars } from "../app/config/env";
import { Article } from "../app/modules/article/article.model";
import { readingMinutes } from "../app/modules/article/article.constants";
import { Country } from "../app/modules/country/country.model";
import { Faq } from "../app/modules/faq/faq.model";
import { IntakeEvent } from "../app/modules/intakeEvent/intakeEvent.model";
import faqs from "./seedResources.faqs";
import { demoGuides, demoIntakes, demoPosts, SAMPLE_BODY } from "./seedResources.demo";

// Starting content for the /resources page. Safe to run again: records already in the
// database (even deleted ones) are left untouched.
//
// The FAQs are the ones the site already showed, so they are published. Everything else is
// SAMPLE content and is created as DRAFTS: check and edit it in the admin panel before
// publishing. Downloads need real files, so add those in the admin panel.
const seed = async () => {
  await mongoose.connect(envVars.DB_URL);
  await Promise.all([Faq.init(), Article.init()]); // make sure the unique indexes exist

  let created = 0;
  for (const [index, [question, answer]] of faqs.entries()) {
    if (await Faq.exists({ question })) continue;
    await Faq.create({ question, answer, order: index + 1, isPublished: true });
    created += 1;
  }
  console.log(`FAQs created: ${created}, skipped: ${faqs.length - created}`);

  const articles = [
    ...demoGuides.map((a, i) => ({ ...a, kind: "guide" as const, order: i + 1 })),
    ...demoPosts.map((a, i) => ({ ...a, kind: "blog" as const, order: i + 1 })),
  ];
  created = 0;
  for (const article of articles) {
    if (await Article.exists({ title: article.title })) continue;
    await Article.create({
      ...article,
      content: SAMPLE_BODY,
      readMinutes: readingMinutes(SAMPLE_BODY),
      isPublished: false,
    });
    created += 1;
  }
  console.log(`Sample guides and posts created as drafts: ${created}, skipped: ${articles.length - created}`);

  created = 0;
  for (const intake of demoIntakes) {
    if (await IntakeEvent.exists({ title: intake.title })) continue;
    const countries = await Country.find({ name: { $in: intake.countries }, isDeleted: false }).select("_id");
    if (countries.length === 0) {
      console.log(`Skipped "${intake.title}": run seed:countries first`);
      continue;
    }
    await IntakeEvent.create({
      title: intake.title,
      deadline: intake.deadline,
      countries: countries.map((c) => c._id),
      isPublished: false,
    });
    created += 1;
  }
  console.log(`Sample intakes created as drafts: ${created}`);
};

seed()
  .catch((error) => {
    console.error("Failed to seed resources:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
