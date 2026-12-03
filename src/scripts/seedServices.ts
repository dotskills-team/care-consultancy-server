/* eslint-disable no-console */
import mongoose from "mongoose";
import { envVars } from "../app/config/env";
import { Service } from "../app/modules/service/service.model";

// One-time import of the seven services that used to be hard-coded in the frontend. Safe
// to run again: a title already in the database (even a deleted one) is left untouched.
const services = [
  ["Universities & Course Selection", "Shortlist the right universities and programmes for your profile, budget and goals.", "🎓", "GraduationCap"],
  ["Application & Admission", "End-to-end application handling and admission follow-up.", "📝", "FileSignature"],
  ["Documentation", "Preparation and checking of your academic and supporting documents.", "📄", "FileCheck2"],
  ["Scholarship Opportunities", "Find and apply for scholarships you qualify for.", "💰", "Award"],
  ["Visa & Air Ticket", "Visa file preparation, guidance and travel booking support.", "🛂", "PlaneTakeoff"],
  ["Post-Arrival Support", "Help settling in after you reach your destination.", "✈️", "MapPinned"],
  ["Career & PR Pathways", "Guidance on work and residency options after your studies.", "🧭", "Compass"],
];

const seed = async () => {
  await mongoose.connect(envVars.DB_URL);
  await Service.init(); // make sure the unique index exists

  let created = 0;
  for (const [index, [title, description, icon, homeIcon]] of services.entries()) {
    if (await Service.exists({ title })) continue;
    await Service.create({
      title,
      description,
      icon,
      homeIcon,
      deliveredBy: "CARE",
      order: index + 1,
      isFeatured: true,
      isPublished: true,
    });
    created += 1;
  }
  console.log(`Services created: ${created}, skipped: ${services.length - created}`);
};

seed()
  .catch((error) => {
    console.error("Failed to seed services:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
