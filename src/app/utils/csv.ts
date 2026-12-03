// Spreadsheets run a cell that starts with one of these as a formula. Exported text comes
// from strangers, so such cells get a leading quote mark, which keeps them as text.
const FORMULA_START = /^[=+\-@\t\r]/;

const toCell = (value: string) => {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

// Starts with a byte order mark so Excel reads the file as UTF-8
export const toCsv = (rows: string[][]): string =>
  "﻿" + rows.map((row) => row.map(toCell).join(",")).join("\r\n");

export interface CsvRow {
  line: number; // line in the file where the row starts, counting from 1
  cells: string[];
}

// Comma-separated values as spreadsheets write them (RFC 4180): a cell in double quotes may
// hold commas, line breaks and doubled quotes. Rows with only empty cells are left out.
// Throws on a quote that is never closed.
export const parseCsv = (text: string): CsvRow[] => {
  const input = text.replace(/^﻿/, ""); // Excel starts UTF-8 files with a byte order mark
  const rows: CsvRow[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let rowLine = 1;

  const endRow = () => {
    cells.push(cell);
    if (cells.some((value) => value.trim() !== "")) rows.push({ line: rowLine, cells });
    cells = [];
    cell = "";
  };

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        if (char === "\n") line++;
        cell += char;
      }
    } else if (char === '"' && cell === "") {
      quoted = true;
    } else if (char === ",") {
      cells.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i++;
      endRow();
      line++;
      rowLine = line;
    } else {
      cell += char;
    }
  }

  if (quoted) throw new Error(`The quote opened on line ${rowLine} is never closed`);
  endRow();
  return rows;
};
