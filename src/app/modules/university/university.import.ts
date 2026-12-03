import { ImportAction, readImportTable, splitList, YES_NO } from "../../utils/csvImport";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { Country } from "../country/country.model";
import {
  IMPORT_COLUMNS,
  IMPORT_MAX_ROWS,
  INTAKE_MONTHS,
  STUDY_LEVELS,
  UNIVERSITY_TYPES,
} from "./university.constants";
import { University } from "./university.model";
import { createUniversityZodSchema, updateUniversityZodSchema } from "./university.validation";

type Column = (typeof IMPORT_COLUMNS)[number];

export interface IUniversityImportRow {
  line: number;
  name: string;
  country: string; // as written in the file
  action: ImportAction;
  errors: string[];
}

interface IPlannedRow extends IUniversityImportRow {
  id?: string; // the record to update
  data?: Record<string, unknown>;
}

// Columns whose cell is used as it is, and the field each one fills
const TEXT_FIELDS: Partial<Record<Column, string>> = {
  city: "city",
  intro: "intro",
  website: "website",
  fee_note: "feeNote",
};

// To name the column, not the field, in an error
const COLUMN_OF: Record<string, Column> = {
  tuitionFee: "tuition_fee",
  feeNote: "fee_note",
  isFeatured: "featured",
  isPublished: "published",
};

// The listed value written in another case ("partner" -> "Partner"). An unknown value is
// returned as it is, for the schema to reject.
const canonical = (options: readonly string[], value: string) =>
  options.find((option) => option.toLowerCase() === value.toLowerCase()) ?? value;

// Matches the unique index: names are compared without case within a country
const keyOf = (countryId: string, name: string) => `${countryId}|${name.toLowerCase()}`;

// The same rules as the form, plus the cell formats only a CSV has
const toInput = (values: Partial<Record<Column, string>>, errors: string[]) => {
  const input: Record<string, unknown> = {};

  for (const [column, field] of Object.entries(TEXT_FIELDS)) {
    const value = values[column as Column];
    if (value) input[field as string] = value;
  }
  if (values.name) input.name = values.name;
  if (values.type) input.type = canonical(UNIVERSITY_TYPES, values.type);
  if (values.levels) input.levels = splitList(values.levels).map((v) => canonical(STUDY_LEVELS, v));
  if (values.intakes) input.intakes = splitList(values.intakes).map((v) => canonical(INTAKE_MONTHS, v));
  if (values.subjects) input.subjects = splitList(values.subjects);

  const number = (column: Column, field: string, pattern: RegExp, hint: string) => {
    const value = values[column];
    if (!value) return;
    if (pattern.test(value)) input[field] = Number(value);
    else errors.push(`${column}: ${hint}`);
  };
  number("ielts", "ielts", /^\d(\.\d)?$/, "use a band such as 6.5");
  number("tuition_fee", "tuitionFee", /^\d+$/, "use a whole number of euros, without commas or symbols");
  number("order", "order", /^\d+$/, "use a whole number");

  const yesNo = (column: Column, field: string) => {
    const value = values[column];
    if (!value) return;
    const parsed = YES_NO[value.toLowerCase()];
    if (parsed === undefined) errors.push(`${column}: use 'yes' or 'no'`);
    else input[field] = parsed;
  };
  yesNo("featured", "isFeatured");
  yesNo("published", "isPublished");

  return input;
};

// Works out what each row would do, without writing anything
const planImport = async (csv: string): Promise<IPlannedRow[]> => {
  const table = readImportTable(csv, {
    columns: IMPORT_COLUMNS,
    required: ["name", "country"],
    maxRows: IMPORT_MAX_ROWS,
  });

  const [countries, existing] = await Promise.all([
    Country.find({ isDeleted: false }).select("name slug"),
    University.find({ isDeleted: false }).select("name country"),
  ]);
  // A country can be written as its name or its URL slug
  const countryIds = new Map<string, string>();
  for (const c of countries) {
    countryIds.set(c.slug.toLowerCase(), String(c._id));
    countryIds.set(c.name.toLowerCase(), String(c._id));
  }
  const existingIds = new Map(existing.map((u) => [keyOf(String(u.country), u.name), String(u._id)]));
  const seen = new Map<string, number>(); // key -> line, to catch repeats inside the file

  const plan: IPlannedRow[] = [];
  for (const { line, values, overflow } of table) {
    const errors: string[] = [];
    const name = values.name ?? "";
    const country = values.country ?? "";
    const countryId = countryIds.get(country.toLowerCase());

    if (overflow) errors.push("Too many values. Put text that has a comma inside double quotes.");
    if (!name) errors.push("name: required");
    if (!country) errors.push("country: required");
    else if (!countryId) errors.push(`country: "${country}" is not in the Countries list. Add it there first.`);

    // An empty cell is left out, so an update keeps what is already saved
    const input = toInput(values, errors);

    if (!name || !countryId) {
      plan.push({ line, name, country, action: "error", errors });
      continue;
    }

    const key = keyOf(countryId, name);
    const firstLine = seen.get(key);
    if (firstLine !== undefined) errors.push(`Same name and country as line ${firstLine}`);
    else seen.set(key, line);

    const id = existingIds.get(key);
    const schema = id ? updateUniversityZodSchema : createUniversityZodSchema;
    const result = await schema.safeParseAsync({ ...input, country: countryId });
    if (!result.success) {
      errors.push(
        ...result.error.issues.map((issue) => {
          const field = String(issue.path[0]);
          return `${COLUMN_OF[field] ?? field}: ${issue.message}`;
        }),
      );
    }

    if (errors.length || !result.success) {
      plan.push({ line, name, country, action: "error", errors });
    } else {
      plan.push({ line, name, country, action: id ? "update" : "create", errors, id, data: result.data });
    }
  }
  return plan;
};

// One at a time: each new record's slug depends on the ones already saved
const writeRows = async (rows: IPlannedRow[]) => {
  for (const row of rows) {
    if (row.id) {
      await University.updateOne({ _id: row.id, isDeleted: false }, row.data as object, {
        runValidators: true,
      });
    } else {
      await University.create(row.data as object); // the model adds the slug
    }
  }
};

// With dryRun it only reports. Otherwise it writes every row, or nothing if any row has an
// error. Rows are matched to live records by name and country: found = update, else create.
const importUniversities = async (csv: string, dryRun: boolean) => {
  const plan = await planImport(csv);
  const count = (action: ImportAction) => plan.filter((r) => r.action === action).length;
  const summary = { create: count("create"), update: count("update"), error: count("error") };
  const imported = !dryRun && summary.error === 0;

  if (imported) {
    try {
      await writeRows(plan);
    } finally {
      // Some rows may be saved even if a later one failed
      await revalidateFrontend(["universities"]);
    }
  }

  const rows: IUniversityImportRow[] = plan.map(({ line, name, country, action, errors }) => ({
    line,
    name,
    country,
    action,
    errors,
  }));
  return { imported, summary, rows };
};

export const UniversityImportServices = { importUniversities };
