import { z } from "zod";
import { displayLabel } from "./blocks";
import { computeVisibility, isAnswered, type RawAnswers, type RawValue } from "./logic";
import {
  LIMITS,
  RATING_MAX,
  isQuestion,
  type AnswerSnapshot,
  type AnswerValue,
  type FormDefinition,
  type QuestionBlock,
} from "./schema";

/** Shape accepted from the network before any per-question checks. */
export const rawAnswersSchema = z.record(
  z.string().max(32),
  z.union([z.string().max(LIMITS.longAnswer), z.array(z.string().max(32)).max(LIMITS.options)]),
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NUMBER_RE = /^-?\d+([.,]\d+)?$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export type FieldResult = { ok: true; value: AnswerValue } | { ok: false; error: string };

function isValidDate(text: string): boolean {
  const match = DATE_RE.exec(text);
  if (!match) return false;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Validate and normalise one answer. */
export function validateField(block: QuestionBlock, raw: RawValue): FieldResult {
  if (!isAnswered(raw)) {
    if (!block.required) return { ok: true, value: null };
    const isPick = block.type === "single_choice" || block.type === "dropdown";
    return {
      ok: false,
      error:
        block.type === "multi_choice"
          ? "Choose at least one option"
          : isPick
            ? "Choose an option"
            : block.type === "rating"
              ? "Choose a rating"
              : "This question is required",
    };
  }

  const text = Array.isArray(raw) ? "" : (raw ?? "").trim();

  switch (block.type) {
    case "short_text":
      return text.length > LIMITS.shortAnswer
        ? { ok: false, error: `Keep it under ${LIMITS.shortAnswer} characters` }
        : { ok: true, value: text };
    case "long_text":
      return text.length > LIMITS.longAnswer
        ? { ok: false, error: `Keep it under ${LIMITS.longAnswer.toLocaleString("en")} characters` }
        : { ok: true, value: text };
    case "email":
      return text.length <= 254 && EMAIL_RE.test(text)
        ? { ok: true, value: text }
        : { ok: false, error: "Enter a valid email address" };
    case "number": {
      if (!NUMBER_RE.test(text)) return { ok: false, error: "Enter a number" };
      const value = Number(text.replace(",", "."));
      return Number.isFinite(value) ? { ok: true, value } : { ok: false, error: "Enter a number" };
    }
    case "date":
      return isValidDate(text)
        ? { ok: true, value: text }
        : { ok: false, error: "Enter a valid date" };
    case "rating": {
      const value = Number(text);
      return Number.isInteger(value) && value >= 1 && value <= RATING_MAX
        ? { ok: true, value }
        : { ok: false, error: "Choose a rating" };
    }
    case "single_choice":
    case "dropdown": {
      if (Array.isArray(raw)) return { ok: false, error: "Choose one option" };
      return block.options.some((option) => option.id === text)
        ? { ok: true, value: text }
        : { ok: false, error: "Choose one of the options" };
    }
    case "multi_choice": {
      const ids = Array.isArray(raw) ? raw : [text];
      const unique = [...new Set(ids)];
      const valid = unique.every((id) => block.options.some((option) => option.id === id));
      if (!valid) return { ok: false, error: "Choose from the listed options" };
      // Keep the order of the options, not the order of clicks.
      return { ok: true, value: block.options.map((o) => o.id).filter((id) => unique.includes(id)) };
    }
  }
}

export type ValidationResult =
  | { ok: true; values: Record<string, AnswerValue> }
  | { ok: false; errors: Record<string, string> };

/**
 * Validate the visible questions (optionally only those in `only`, e.g. the current step).
 * Hidden questions are skipped and never appear in `values`.
 */
export function validateAnswers(
  definition: FormDefinition,
  answers: RawAnswers,
  only?: ReadonlySet<string>,
): ValidationResult {
  const visible = computeVisibility(definition, answers);
  const values: Record<string, AnswerValue> = {};
  const errors: Record<string, string> = {};
  for (const block of definition.blocks) {
    if (!isQuestion(block) || !visible.has(block.id)) continue;
    if (only && !only.has(block.id)) continue;
    const result = validateField(block, answers[block.id]);
    if (result.ok) values[block.id] = result.value;
    else errors[block.id] = result.error;
  }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, values };
}

/** Turn validated values into stored snapshots (choice ids become option labels). */
export function buildAnswerSnapshots(
  definition: FormDefinition,
  values: Record<string, AnswerValue>,
): AnswerSnapshot[] {
  const snapshots: AnswerSnapshot[] = [];
  for (const block of definition.blocks) {
    if (!isQuestion(block) || !(block.id in values)) continue;
    const value = values[block.id] ?? null;
    const snapshot: AnswerSnapshot = { blockId: block.id, label: displayLabel(block.label), type: block.type, value };
    if ("options" in block && value !== null) {
      const ids = Array.isArray(value) ? value : [String(value)];
      const labelOf = (id: string) => block.options.find((option) => option.id === id)?.label ?? id;
      snapshot.optionIds = ids;
      snapshot.value = Array.isArray(value) ? ids.map(labelOf) : labelOf(String(value));
    }
    snapshots.push(snapshot);
  }
  return snapshots;
}

export type SubmissionResult =
  | { ok: true; answers: AnswerSnapshot[] }
  | { ok: false; errors: Record<string, string> };

/** Everything the server does with an incoming submission, in one pure step. */
export function validateSubmission(definition: FormDefinition, input: unknown): SubmissionResult {
  const parsed = rawAnswersSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: { _form: "The answers could not be read" } };
  const result = validateAnswers(definition, parsed.data);
  if (!result.ok) return result;
  return { ok: true, answers: buildAnswerSnapshots(definition, result.values) };
}
