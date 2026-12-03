// Shared by the CSV importers (program.import.ts, university.import.ts).
import httpStatus from "http-status-codes";
import AppError from "../errorHelpers/appError";
import { CsvRow, parseCsv } from "./csv";

export type ImportAction = "create" | "update" | "error";

export const YES_NO: Record<string, boolean> = {
  yes: true, true: true, "1": true, published: true,
  no: false, false: false, "0": false, draft: false,
};

/** A cell holding several values, separated by ";" or "|" */
export const splitList = (value: string) =>
  value.split(/[;|]/).map((s) => s.trim()).filter(Boolean);

const badRequest = (message: string) => new AppError(httpStatus.BAD_REQUEST, message);

interface Options<C extends string> {
  columns: readonly C[];
  required: readonly C[];
  maxRows: number;
}

// The header row names the columns, in any order. Empty cells are left out of `values`.
export const readImportTable = <C extends string>(
  csv: string,
  { columns: allowed, required, maxRows }: Options<C>,
) => {
  // Left by a file that was not saved as UTF-8; importing it would store broken text
  if (csv.includes("�")) {
    throw badRequest("The file has unreadable characters. Save it as 'CSV UTF-8' and try again.");
  }

  let rows: CsvRow[];
  try {
    rows = parseCsv(csv);
  } catch (error) {
    throw badRequest((error as Error).message);
  }

  const [header, ...body] = rows;
  if (!header) throw badRequest("The file is empty");

  const columns = header.cells.map((cell) => cell.trim().toLowerCase());
  const unknown = columns.filter((c) => c && !(allowed as readonly string[]).includes(c));
  if (unknown.length) {
    throw badRequest(
      `Unknown column: ${unknown.join(", ")}. Use ${allowed.join(", ")}, separated by commas.`,
    );
  }
  const named = columns.filter(Boolean);
  if (new Set(named).size !== named.length) throw badRequest("A column appears more than once");
  if (required.some((c) => !columns.includes(c))) {
    throw badRequest(
      `The first row must have the column names, including ${required.map((c) => `'${c}'`).join(" and ")}`,
    );
  }
  if (!body.length) throw badRequest("The file has no rows below the column names");
  if (body.length > maxRows) throw badRequest(`Import at most ${maxRows} rows at a time`);

  return body.map((row) => {
    const values: Partial<Record<C, string>> = {};
    columns.forEach((column, index) => {
      const value = (row.cells[index] ?? "").trim();
      if (column && value) values[column as C] = value;
    });
    // A value past the last column usually means an unquoted comma shifted the row
    const overflow = row.cells.slice(columns.length).some((cell) => cell.trim() !== "");
    return { line: row.line, values, overflow };
  });
};
