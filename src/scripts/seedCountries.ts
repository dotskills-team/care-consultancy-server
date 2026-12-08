/* eslint-disable no-console */
import mongoose from "mongoose";
import { envVars } from "../app/config/env";
import { Country } from "../app/modules/country/country.model";

// One-time import of the countries that used to be hard-coded in the frontend. Safe to
// run again: any slug already in the database (even a deleted one) is left untouched.
const countries = [
  ["sweden", "Sweden", "se", "Innovation-led universities, a strong research culture and an English-friendly study environment in Scandinavia."],
  ["spain", "Spain", "es", "Respected universities and business schools, a vibrant lifestyle and a growing range of English-taught programmes."],
  ["malta", "Malta", "mt", "An English-speaking Mediterranean island with a compact, welcoming student community and EU access."],
  ["finland", "Finland", "fi", "A top-ranked education system, research-driven teaching and a safe, high-quality living environment."],
  ["netherlands", "Netherlands", "nl", "A pioneer in English-taught degrees with internationally recognised universities and a global outlook."],
  ["italy", "Italy", "it", "Historic universities, strong design, engineering and arts programmes, and scholarships for international students."],
  ["romania", "Romania", "ro", "Affordable, EU-recognised education with strong programmes in medicine, engineering and IT."],
];

const highlights = [
  "Globally recognised degrees and strong graduate outcomes.",
  "Scholarships and tuition support for international students.",
  "Post-study work opportunities and career pathways.",
  "Safe, student-friendly cities and support services.",
];

const seed = async () => {
  await mongoose.connect(envVars.DB_URL);
  await Country.init(); // make sure the unique indexes exist

  let created = 0;
  for (const [index, [slug, name, code, intro]] of countries.entries()) {
    if (await Country.exists({ slug })) continue;
    // tuition, visa, work rules and intakes are still pending from the client.
    // The model generates the slug from the name; here it matches the one above.
    await Country.create({
      name,
      code,
      continent: "europe", // all seven launch countries are in Europe
      intro,
      image: `/images/destinations/${slug}.jpg`,
      highlights,
      order: index + 1,
      isFeatured: true,
      isPublished: true,
    });
    created += 1;
  }
  console.log(`Countries created: ${created}, skipped: ${countries.length - created}`);
};

seed()
  .catch((error) => {
    console.error("Failed to seed countries:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
