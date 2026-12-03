/* eslint-disable no-console */
import mongoose from "mongoose";
import { envVars } from "../app/config/env";
import { Program } from "../app/modules/program/program.model";

// One-time import of the study levels and subject categories that used to be hard-coded
// in the frontend. Safe to run again: a name already in the database (even a deleted one)
// is left untouched.
const levels = [
  { name: "Foundation", description: "Bridge to undergraduate study", subjects: ["Science", "Business", "Arts"] },
  { name: "Undergraduate", description: "Bachelor's degrees", subjects: ["Engineering", "Business", "Computer Science", "Health"] },
  { name: "Postgraduate", description: "Master's degrees", subjects: ["MBA", "Data Science", "Public Health", "Law"] },
  { name: "PhD / Research", description: "Research opportunities", subjects: ["Engineering", "Sciences", "Social Sciences"] },
];

const subjectCategories = [
  ["Business & Management", "💼"],
  ["Engineering & Technology", "⚙️"],
  ["Computer Science & IT", "💻"],
  ["Health & Medicine", "🩺"],
  ["Arts & Humanities", "🎨"],
  ["Law", "⚖️"],
  ["Natural Sciences", "🔬"],
  ["Social Sciences", "🌍"],
];

const programs = [
  ...levels.map((level, index) => ({ ...level, kind: "level" as const, order: index + 1 })),
  ...subjectCategories.map(([name, icon], index) => ({ name, icon, kind: "subject" as const, order: index + 1 })),
];

const seed = async () => {
  await mongoose.connect(envVars.DB_URL);
  await Program.init(); // make sure the unique index exists

  let created = 0;
  for (const program of programs) {
    if (await Program.exists({ name: program.name, kind: program.kind })) continue;
    await Program.create({ ...program, isPublished: true });
    created += 1;
  }
  console.log(`Programs created: ${created}, skipped: ${programs.length - created}`);
};

seed()
  .catch((error) => {
    console.error("Failed to seed programs:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
