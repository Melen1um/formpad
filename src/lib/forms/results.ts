import { displayLabel } from "./blocks";
import {
  RATING_MAX,
  isChoice,
  isQuestion,
  type AnswerSnapshot,
  type AnswerValue,
  type FormDefinition,
  type QuestionBlock,
} from "./schema";

export type SubmissionRecord = {
  id: string;
  createdAt: Date;
  answers: AnswerSnapshot[];
};

export type ResultColumn = {
  blockId: string;
  label: string;
  type: QuestionBlock["type"];
  /** The question is no longer in the form; answers are kept. */
  removed: boolean;
};

export type ResultRow = {
  id: string;
  createdAt: Date;
  cells: string[];
};

export function formatAnswer(value: AnswerValue | undefined): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join("; ");
  return String(value);
}

/** Columns: current questions in form order, then questions that were removed later. */
export function buildResultsTable(
  definition: FormDefinition,
  submissions: SubmissionRecord[],
): { columns: ResultColumn[]; rows: ResultRow[] } {
  const columns: ResultColumn[] = [];
  const known = new Set<string>();
  for (const block of definition.blocks) {
    if (!isQuestion(block)) continue;
    columns.push({
      blockId: block.id,
      label: displayLabel(block.label),
      type: block.type,
      removed: false,
    });
    known.add(block.id);
  }
  for (const submission of submissions) {
    for (const answer of submission.answers) {
      if (known.has(answer.blockId)) continue;
      columns.push({ blockId: answer.blockId, label: answer.label, type: answer.type, removed: true });
      known.add(answer.blockId);
    }
  }
  const rows = submissions.map((submission) => {
    const byId = new Map(submission.answers.map((answer) => [answer.blockId, answer.value]));
    return {
      id: submission.id,
      createdAt: submission.createdAt,
      cells: columns.map((column) => formatAnswer(byId.get(column.blockId))),
    };
  });
  return { columns, rows };
}

export type QuestionSummary = {
  blockId: string;
  label: string;
  type: QuestionBlock["type"];
  answered: number;
  total: number;
  /** Choice and rating questions: one bar per option or star value. */
  counts?: { label: string; count: number }[];
  average?: number;
  /** Text-like questions: the latest few answers. */
  latest?: string[];
};

export function summarize(
  definition: FormDefinition,
  submissions: SubmissionRecord[],
): QuestionSummary[] {
  const total = submissions.length;
  return definition.blocks.filter(isQuestion).map((block) => {
    const answers: AnswerSnapshot[] = [];
    for (const submission of submissions) {
      const answer = submission.answers.find((a) => a.blockId === block.id);
      if (answer && answer.value !== null && !(Array.isArray(answer.value) && answer.value.length === 0)) {
        answers.push(answer);
      }
    }
    const values = answers.map((answer) => answer.value);
    const summary: QuestionSummary = {
      blockId: block.id,
      label: displayLabel(block.label),
      type: block.type,
      answered: values.length,
      total,
    };

    if (isChoice(block)) {
      // Count by option id; older answers without ids fall back to the label.
      const counts = new Map<string, number>(block.options.map((option) => [option.id, 0]));
      const idByLabel = new Map(block.options.map((option) => [option.label, option.id]));
      let other = 0;
      for (const answer of answers) {
        const ids =
          answer.optionIds ??
          (Array.isArray(answer.value) ? answer.value : [String(answer.value)]).map((label) => idByLabel.get(label) ?? "");
        for (const id of ids) {
          if (counts.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
          else other += 1;
        }
      }
      summary.counts = block.options.map((option, index) => ({
        label: option.label.trim() || `Option ${index + 1}`,
        count: counts.get(option.id) ?? 0,
      }));
      if (other > 0) summary.counts.push({ label: "Removed options", count: other });
    } else if (block.type === "rating") {
      const numbers = values.map(Number).filter(Number.isFinite);
      summary.counts = Array.from({ length: RATING_MAX }, (_, i) => RATING_MAX - i).map((star) => ({
        label: `${star} ${star === 1 ? "star" : "stars"}`,
        count: numbers.filter((n) => n === star).length,
      }));
      if (numbers.length > 0) summary.average = numbers.reduce((a, b) => a + b, 0) / numbers.length;
    } else if (block.type === "number") {
      const numbers = values.map(Number).filter(Number.isFinite);
      if (numbers.length > 0) summary.average = numbers.reduce((a, b) => a + b, 0) / numbers.length;
      summary.latest = values.slice(0, 3).map((value) => formatAnswer(value));
    } else {
      summary.latest = values.slice(0, 3).map((value) => formatAnswer(value));
    }
    return summary;
  });
}

export function completionRate(views: number, submissions: number): number | null {
  if (views <= 0) return null;
  return Math.min(1, submissions / views);
}
