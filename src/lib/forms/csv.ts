import type { ResultColumn, ResultRow } from "./results";

const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * One CSV cell. Quotes when needed (RFC 4180) and neutralises spreadsheet formulas,
 * except for plain numbers such as "-5".
 */
export function csvCell(value: string): string {
  let text = value;
  if (FORMULA_START.test(text) && !PLAIN_NUMBER.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text) || text !== text.trim()) {
    text = `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** UTF-8 with BOM so Excel detects the encoding; CRLF line endings. */
export function toCsv(rows: string[][]): string {
  return "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ` +
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`
  );
}

export function resultsToCsv(columns: ResultColumn[], rows: ResultRow[]): string {
  const header = [
    "Submitted at",
    ...columns.map((column) => (column.removed ? `${column.label} (removed)` : column.label)),
  ];
  return toCsv([header, ...rows.map((row) => [formatTimestamp(row.createdAt), ...row.cells])]);
}
