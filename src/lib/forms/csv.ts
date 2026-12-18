import type { ResultColumn, ResultRow } from "./results";

/**
 * "," for Google Sheets, Numbers and English Excel.
 * ";" for Excel in locales that use a comma as the decimal sign (French, German, Russian...),
 * which otherwise opens the file as a single column.
 */
export type Delimiter = "," | ";";

const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * One CSV cell. Quotes when needed (RFC 4180) and neutralises spreadsheet formulas,
 * except for plain numbers such as "-5".
 */
export function csvCell(value: string, delimiter: Delimiter = ","): string {
  let text = value;
  if (FORMULA_START.test(text) && !PLAIN_NUMBER.test(text)) text = `'${text}`;
  if (/["\r\n]/.test(text) || text.includes(delimiter) || text !== text.trim()) {
    text = `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** UTF-8 with BOM so Excel detects the encoding; CRLF line endings. */
export function toCsv(rows: string[][], delimiter: Delimiter = ","): string {
  const body = rows.map((row) => row.map((cell) => csvCell(cell, delimiter)).join(delimiter)).join("\r\n");
  return "\uFEFF" + body + "\r\n";
}

export function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ` +
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`
  );
}

export function resultsToCsv(columns: ResultColumn[], rows: ResultRow[], delimiter: Delimiter = ","): string {
  const header = [
    "Submitted at",
    ...columns.map((column) => (column.removed ? `${column.label} (removed)` : column.label)),
  ];
  return toCsv([header, ...rows.map((row) => [formatTimestamp(row.createdAt), ...row.cells])], delimiter);
}
