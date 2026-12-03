import { ArticleServices } from "../article/article.service";
import { Country } from "../country/country.model";
import { CountryServices } from "../country/country.service";
import { FaqServices } from "../faq/faq.service";
import { IntakeEventServices } from "../intakeEvent/intakeEvent.service";
import { ProgramServices } from "../program/program.service";
import { ScholarshipServices } from "../scholarship/scholarship.service";
import { ServiceServices } from "../service/service.service";
import { University } from "../university/university.model";
import { PUBLIC_UNIVERSITY_PROJECTION } from "../university/university.constants";
import { COMPANY_INFO } from "./chat.company";
import { KNOWLEDGE_CACHE_MS, MAX_KNOWLEDGE_CHARS } from "./chat.constants";

// Only published website content belongs here, read through the same public queries the
// website uses. Never add inquiries, users or anything else behind a permission: the model
// can be talked into repeating whatever it is given.

interface UniversityEntry {
  line: string;
  // Lower-case names that make this university relevant to a question
  keywords: string[];
}

interface Snapshot {
  base: string;
  universities: UniversityEntry[];
  universityCounts: string;
}

type Named = { name: string; slug?: string };

// One line per fact: newlines inside a field could pass for a new section
const clip = (value: string | undefined | null, max: number) => {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max)}...` : text;
};

const fields = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" | ");

const section = (title: string, lines: string[]) => (lines.length ? `## ${title}\n${lines.join("\n")}` : "");

// Keeps whole lines, up to `max` characters
const takeLines = (lines: string[], max: number) => {
  const kept: string[] = [];
  let size = 0;
  for (const line of lines) {
    size += line.length + 1;
    if (size > max) break;
    kept.push(line);
  }
  return kept;
};

// What visitors tend to call each study level
const LEVEL_WORDS: Record<string, string[]> = {
  Foundation: ["foundation"],
  Diploma: ["diploma"],
  Undergraduate: ["undergraduate", "bachelor", "bsc", "bba", "honours"],
  Postgraduate: ["postgraduate", "master", "msc", "mba"],
  "PhD / Research": ["phd", "doctora", "research"],
};

// Too common in subject names to say anything about what a visitor wants
const COMMON_WORDS = ["and", "the", "for", "with", "studies", "study"];

const words = (value: string) => value.toLowerCase().split(/[^a-z0-9]+/);

const loadUniversities = async () => {
  const countries = await Country.find({ isDeleted: false, isPublished: true }).select("_id");
  const universities = await University.find({
    isDeleted: false,
    isPublished: true,
    country: { $in: countries.map((c) => c._id) },
  })
    .select(PUBLIC_UNIVERSITY_PROJECTION)
    .populate("country", "name slug")
    .sort({ order: 1, name: 1 });

  const counts = new Map<string, number>();
  const entries: UniversityEntry[] = universities.map((u) => {
    const country = (u.country as unknown as Named).name;
    counts.set(country, (counts.get(country) ?? 0) + 1);
    return {
      line: `- ${fields(
        u.name,
        `${u.city}, ${country}`,
        u.type,
        u.levels.length > 0 && `levels: ${u.levels.join(", ")}`,
        u.subjects.length > 0 && `subjects: ${clip(u.subjects.join(", "), 200)}`,
        u.ielts != null && `IELTS: ${u.ielts}`,
        u.tuitionFee != null && `tuition: EUR ${u.tuitionFee}`,
        u.feeNote && `fee note: ${clip(u.feeNote, 150)}`,
        u.intakes.length > 0 && `intakes: ${u.intakes.join(", ")}`,
        `page: /universities/${u.slug}`,
      )}`,
      // Whole names, each word of the subjects ("computer" finds "Computer Science"),
      // and the words for the levels offered
      keywords: [
        ...new Set([
          ...[u.name, u.city, country, ...u.subjects].map((value) => value.trim().toLowerCase()),
          ...u.subjects.flatMap(words).filter((word) => !COMMON_WORDS.includes(word)),
          ...u.levels.flatMap((level) => LEVEL_WORDS[level] ?? []),
        ]),
      ].filter((word) => word.length > 2),
    };
  });

  return {
    universities: entries,
    universityCounts: [...counts].map(([name, count]) => `${name}: ${count}`).join(", "),
  };
};

const loadSnapshot = async (): Promise<Snapshot> => {
  const [countries, services, faqs, scholarships, intakes, programs, guides, posts, universities] =
    await Promise.all([
      CountryServices.getPublishedCountries({}),
      ServiceServices.getPublishedServices(),
      FaqServices.getPublishedFaqs(),
      ScholarshipServices.getPublishedScholarships(),
      IntakeEventServices.getPublishedIntakeEvents(),
      ProgramServices.getPublishedPrograms(),
      ArticleServices.getPublishedArticles({ kind: "guide", limit: "20" }),
      ArticleServices.getPublishedArticles({ kind: "blog", limit: "20" }),
      loadUniversities(),
    ]);

  // In order of importance: if the content outgrows the limit, the end is cut
  const base = [
    section("Company", [COMPANY_INFO]),
    section(
      "Destination countries",
      countries.map(
        (c) =>
          `- ${fields(
            c.name,
            clip(c.intro, 300),
            c.tuition && `tuition: ${clip(c.tuition, 200)}`,
            c.visa && `visa: ${clip(c.visa, 300)}`,
            c.workRules && `work rules: ${clip(c.workRules, 300)}`,
            c.intakes.length > 0 && `intakes: ${c.intakes.join(", ")}`,
            c.highlights.length > 0 && `highlights: ${clip(c.highlights.join("; "), 300)}`,
            `page: /destinations/${c.slug}`,
          )}`,
      ),
    ),
    section(
      "CARE services",
      services.map(
        (s) =>
          `- ${fields(s.title, clip(s.description, 300), `delivered by: ${s.deliveredBy === "CARE" ? "CARE" : "a partner"}`)}`,
      ),
    ),
    section(
      "Frequently asked questions",
      faqs.map((f) => `- Q: ${clip(f.question, 200)} A: ${clip(f.answer, 600)}`),
    ),
    section(
      "Open scholarships",
      scholarships.map(
        (s) =>
          `- ${fields(
            s.name,
            (s.country as unknown as Named).name,
            s.levels.length > 0 && `levels: ${s.levels.join(", ")}`,
            `amount: ${clip(s.amount, 150)}`,
            s.provider && `provider: ${clip(s.provider, 100)}`,
            s.deadline ? `deadline: ${s.deadline}` : "no fixed deadline",
            s.link && `official link: ${s.link}`,
          )}`,
      ),
    ),
    section(
      "Upcoming intakes",
      (
        intakes as unknown as {
          title: string;
          countries: Named[];
          opensAt: string;
          deadline: string;
          status: string;
        }[]
      ).map(
        (i) =>
          `- ${fields(
            i.title,
            i.countries.map((c) => c.name).join(", "),
            i.opensAt && `opens: ${i.opensAt}`,
            `deadline: ${i.deadline}`,
            `status: ${i.status}`,
          )}`,
      ),
    ),
    section(
      "Study levels and subject areas",
      programs.map(
        (p) =>
          `- ${fields(
            p.name,
            p.description && clip(p.description, 200),
            p.subjects.length > 0 && clip(p.subjects.join(", "), 200),
          )}`,
      ),
    ),
    section(
      "Articles on the website",
      [...guides.data, ...posts.data].map((a) => `- ${fields(a.title, `page: /resources/${a.slug}`)}`),
    ),
  ]
    .filter(Boolean)
    .join("\n\n");

  return { base, ...universities };
};

let cache: { expiresAt: number; snapshot: Promise<Snapshot> } | null = null;

const getSnapshot = () => {
  if (!cache || cache.expiresAt <= Date.now()) {
    const entry = { expiresAt: Date.now() + KNOWLEDGE_CACHE_MS, snapshot: loadSnapshot() };
    // A failed read must not be reused
    entry.snapshot.catch(() => {
      if (cache === entry) cache = null;
    });
    cache = entry;
  }
  return cache.snapshot;
};

// Every university if they fit. Otherwise those that best match the conversation come
// first, and others fill the remaining room so there is always something to compare. The
// match is on English text, so a question only in Bangla script gets the list in its
// normal order.
const universitySection = ({ universities, universityCounts }: Snapshot, conversation: string, room: number) => {
  if (!universities.length) return "";

  const all = universities.map((u) => u.line);
  if (all.join("\n").length <= room) return section("Universities (complete list)", all);

  const text = conversation.toLowerCase();
  // The sort is stable, so equal scores keep the website's order
  const ranked = universities
    .map((u) => ({ line: u.line, score: u.keywords.filter((word) => text.includes(word)).length }))
    .sort((a, b) => b.score - a.score)
    .map((u) => u.line);

  return section("Universities (only part of the list; the full list is at /universities)", [
    `Number listed per country: ${universityCounts}`,
    ...takeLines(ranked, Math.max(0, room - universityCounts.length - 200)),
  ]);
};

export const buildKnowledge = async (conversation: string) => {
  const snapshot = await getSnapshot();
  // Leave some room for universities even when the other content is very long
  const base = takeLines(snapshot.base.split("\n"), MAX_KNOWLEDGE_CHARS - 8000).join("\n");
  const universities = universitySection(snapshot, conversation, MAX_KNOWLEDGE_CHARS - base.length);
  return [base, universities].filter(Boolean).join("\n\n");
};
