import { readImportTable, splitList, YES_NO } from "../../utils/csvImport";
import { revalidateFrontend } from "../../utils/revalidateFrontend";
import { IMPORT_COLUMNS, IMPORT_MAX_ROWS } from "./program.constants";
import { IProgram } from "./program.interface";
import { Program } from "./program.model";
import { forKind } from "./program.service";
import { createProgramZodSchema, updateProgramZodSchema } from "./program.validation";

type Kind = IProgram["kind"];

export interface IImportRow {
  line: number;
  kind: Kind | null;
  name: string;
  action: "create" | "update" | "error";
  errors: string[];
}

interface IPlannedRow extends IImportRow {
  id?: string; // the record to update
  data?: Partial<IProgram>;
}

const KIND_NAMES: Record<string, Kind> = {
  level: "level",
  "study level": "level",
  subject: "subject",
  "subject category": "subject",
};

// Matches the unique index: names are compared without case within a kind
const keyOf = (kind: Kind, name: string) => `${kind}|${name.toLowerCase()}`;

// Works out what each row would do, without writing anything
const planImport = async (csv: string): Promise<IPlannedRow[]> => {
  const table = readImportTable(csv, {
    columns: IMPORT_COLUMNS,
    required: ["kind", "name"],
    maxRows: IMPORT_MAX_ROWS,
  });

  const existing = await Program.find({ isDeleted: false }).select("kind name");
  const existingIds = new Map(existing.map((p) => [keyOf(p.kind, p.name), String(p._id)]));
  const seen = new Map<string, number>(); // key -> line, to catch repeats inside the file

  return table.map(({ line, values, overflow }) => {
    const errors: string[] = [];
    const name = values.name ?? "";
    const kind = KIND_NAMES[(values.kind ?? "").toLowerCase()] ?? null;

    if (overflow) errors.push("Too many values. Put text that has a comma inside double quotes.");
    if (!kind) errors.push("kind: use 'level' or 'subject'");
    if (!name) errors.push("name: required");

    // An empty cell is left out, so an update keeps what is already saved
    const input: Record<string, unknown> = {};
    if (name) input.name = name;
    if (values.description) input.description = values.description;
    if (values.icon) input.icon = values.icon;
    if (values.subjects) {
      input.subjects = splitList(values.subjects);
    }
    if (values.order) {
      if (/^\d+$/.test(values.order)) input.order = Number(values.order);
      else errors.push("order: use a whole number");
    }
    if (values.published) {
      const published = YES_NO[values.published.toLowerCase()];
      if (published === undefined) errors.push("published: use 'yes' or 'no'");
      else input.isPublished = published;
    }

    if (!kind || !name) return { line, kind, name, action: "error" as const, errors };

    const key = keyOf(kind, name);
    const firstLine = seen.get(key);
    if (firstLine !== undefined) errors.push(`Same kind and name as line ${firstLine}`);
    else seen.set(key, line);

    // The same rules as the form
    const id = existingIds.get(key);
    const result = id
      ? updateProgramZodSchema.safeParse(input)
      : createProgramZodSchema.safeParse({ ...input, kind });
    if (!result.success) {
      errors.push(...result.error.issues.map((issue) => `${issue.path[0]}: ${issue.message}`));
    }

    if (errors.length || !result.success) {
      return { line, kind, name, action: "error" as const, errors };
    }
    return {
      line,
      kind,
      name,
      action: id ? ("update" as const) : ("create" as const),
      errors,
      id,
      data: result.data as Partial<IProgram>,
    };
  });
};

// New rows without a position go after the others of their kind, in file order
const writeRows = async (rows: IPlannedRow[]) => {
  const nextOrder: Record<Kind, number> = { level: 1, subject: 1 };
  for (const kind of Object.keys(nextOrder) as Kind[]) {
    const last = await Program.findOne({ kind, isDeleted: false }).sort({ order: -1 }).select("order");
    const inFile = rows.filter((r) => r.kind === kind).map((r) => r.data?.order ?? 0);
    nextOrder[kind] = Math.max(last?.order ?? 0, ...inFile) + 1;
  }

  for (const row of rows) {
    const kind = row.kind as Kind;
    const data = row.data as Partial<IProgram>;
    if (row.id) {
      await Program.updateOne({ _id: row.id, isDeleted: false }, forKind(data, kind), {
        runValidators: true,
      });
    } else {
      await Program.create({ ...forKind(data, kind), kind, order: data.order ?? nextOrder[kind]++ });
    }
  }
};

// With dryRun it only reports. Otherwise it writes every row, or nothing if any row has an
// error. Rows are matched to live records by kind and name: found = update, else create.
const importPrograms = async (csv: string, dryRun: boolean) => {
  const plan = await planImport(csv);
  const count = (action: IImportRow["action"]) => plan.filter((r) => r.action === action).length;
  const summary = { create: count("create"), update: count("update"), error: count("error") };
  const imported = !dryRun && summary.error === 0;

  if (imported) {
    try {
      await writeRows(plan);
    } finally {
      // Some rows may be saved even if a later one failed
      await revalidateFrontend(["programs"]);
    }
  }

  const rows: IImportRow[] = plan.map(({ line, kind, name, action, errors }) => ({
    line,
    kind,
    name,
    action,
    errors,
  }));
  return { imported, summary, rows };
};

export const ProgramImportServices = { importPrograms };
