/* eslint-disable no-console */
import mongoose from "mongoose";
import { envVars } from "../app/config/env";
import { Continent } from "../app/modules/continent/continent.model";

// Starting continents; more can be added in the admin panel (Countries > Manage continents).
// Safe to run again: any slug already in the database (even a deleted one) is left untouched.
// Run before seed:countries, whose countries use "europe".
const continents = [
  ["europe", "Europe", "🌍"],
  ["asia", "Asia", "🌏"],
  ["north-america", "North America", "🌎"],
  ["south-america", "South America", "🌎"],
  ["africa", "Africa", "🌍"],
  ["oceania", "Oceania", "🌏"],
];

const seed = async () => {
  await mongoose.connect(envVars.DB_URL);
  await Continent.init(); // make sure the unique indexes exist

  let created = 0;
  for (const [index, [slug, name, emoji]] of continents.entries()) {
    if (await Continent.exists({ slug })) continue;
    // The model generates the slug from the name; here it matches the one above
    await Continent.create({ name, emoji, order: index + 1 });
    created += 1;
  }
  console.log(`Continents created: ${created}, skipped: ${continents.length - created}`);
};

seed()
  .catch((error) => {
    console.error("Failed to seed continents:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
