import {
  isChoice,
  isQuestion,
  type Block,
  type Condition,
  type FormDefinition,
  type QuestionBlock,
} from "./schema";

/** Answers as the browser holds them: strings, or arrays of option ids for checkboxes. */
export type RawValue = string | string[] | undefined;
export type RawAnswers = Record<string, RawValue>;

export function isAnswered(value: RawValue): boolean {
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === "string" && value.trim().length > 0;
}

function asText(value: RawValue): string {
  if (Array.isArray(value)) return value.join(" ");
  return (value ?? "").trim();
}

function equalsValue(source: QuestionBlock, value: RawValue, expected: string): boolean {
  if (!isAnswered(value)) return false;
  switch (source.type) {
    case "multi_choice":
      return Array.isArray(value) && value.includes(expected);
    case "single_choice":
    case "dropdown":
      return value === expected;
    case "number":
    case "rating": {
      const a = Number(asText(value));
      const b = Number(expected.trim());
      return Number.isFinite(a) && Number.isFinite(b) && a === b;
    }
    default:
      return asText(value).toLowerCase() === expected.trim().toLowerCase();
  }
}

function containsValue(source: QuestionBlock, value: RawValue, expected: string): boolean {
  if (!isAnswered(value)) return false;
  if (isChoice(source)) return equalsValue(source, value, expected);
  const needle = expected.trim().toLowerCase();
  if (needle.length === 0) return false;
  return asText(value).toLowerCase().includes(needle);
}

export function evaluateCondition(
  condition: Condition,
  source: QuestionBlock,
  value: RawValue,
): boolean {
  const expected = condition.value ?? "";
  switch (condition.operator) {
    case "is_answered":
      return isAnswered(value);
    case "is_not_answered":
      return !isAnswered(value);
    case "equals":
      return equalsValue(source, value, expected);
    case "not_equals":
      // A follow-up needs an answer to react to: an empty source never matches.
      return isAnswered(value) && !equalsValue(source, value, expected);
    case "contains":
      return containsValue(source, value, expected);
  }
}

/**
 * Ids of the blocks a respondent sees for the given answers.
 * A question whose condition source is hidden treats that source as unanswered,
 * so hiding cascades down the form.
 */
export function computeVisibility(definition: FormDefinition, answers: RawAnswers): Set<string> {
  const visible = new Set<string>();
  const byId = new Map<string, Block>();
  for (const block of definition.blocks) {
    byId.set(block.id, block);
    if (!isQuestion(block) || !block.logic) {
      visible.add(block.id);
      continue;
    }
    const source = byId.get(block.logic.blockId);
    if (!source || !isQuestion(source) || source.id === block.id) {
      // Broken reference: ignore the condition rather than hide the question forever.
      visible.add(block.id);
      continue;
    }
    const sourceValue = visible.has(source.id) ? answers[source.id] : undefined;
    if (evaluateCondition(block.logic, source, sourceValue)) visible.add(block.id);
  }
  return visible;
}

/** Blocks split into steps at page breaks. Empty steps are dropped. */
export function getPages(definition: FormDefinition): Block[][] {
  const pages: Block[][] = [];
  let current: Block[] = [];
  for (const block of definition.blocks) {
    if (block.type === "page_break") {
      if (current.length > 0) pages.push(current);
      current = [];
    } else {
      current.push(block);
    }
  }
  if (current.length > 0) pages.push(current);
  return pages;
}

/** Comparisons that make sense for each kind of source question. */
export function allowedOperators(source: QuestionBlock): Condition["operator"][] {
  if (isChoice(source) || source.type === "number" || source.type === "rating") {
    return ["equals", "not_equals", "is_answered", "is_not_answered"];
  }
  return ["equals", "not_equals", "contains", "is_answered", "is_not_answered"];
}

export function needsValue(operator: Condition["operator"]): boolean {
  return operator === "equals" || operator === "not_equals" || operator === "contains";
}

/** Whether `candidate` may be used as the condition source for the block at `index`. */
export function canBeConditionSource(definition: FormDefinition, index: number, candidateId: string) {
  const sourceIndex = definition.blocks.findIndex((block) => block.id === candidateId);
  if (sourceIndex < 0 || sourceIndex >= index) return false;
  const source = definition.blocks[sourceIndex];
  return source !== undefined && isQuestion(source);
}

/**
 * Conditions that are valid but unfinished, for example "is" with no value yet.
 * They are allowed while editing and block publishing.
 */
export function conditionProblems(definition: FormDefinition): { blockId: string; message: string }[] {
  const problems: { blockId: string; message: string }[] = [];
  for (const block of definition.blocks) {
    if (!isQuestion(block) || !block.logic || !needsValue(block.logic.operator)) continue;
    const source = definition.blocks.find((b) => b.id === block.logic?.blockId);
    if (!source || !isQuestion(source) || isChoice(source)) continue;
    const value = (block.logic.value ?? "").trim();
    if (!value) problems.push({ blockId: block.id, message: "needs a value to compare with" });
    else if (source.type === "number" && !Number.isFinite(Number(value.replace(",", ".")))) {
      problems.push({ blockId: block.id, message: "needs a number to compare with" });
    }
  }
  return problems;
}

/**
 * Remove conditions that can no longer work: the source is gone, is not a question,
 * is placed below, or points to an option that was deleted.
 * Returns the cleaned definition and the ids of questions that lost their condition.
 */
export function sanitizeLogic(definition: FormDefinition): {
  definition: FormDefinition;
  removed: string[];
} {
  const removed: string[] = [];
  const blocks = definition.blocks.map((block, index) => {
    if (!isQuestion(block) || !block.logic) return block;
    const logic = block.logic;
    let valid = canBeConditionSource(definition, index, logic.blockId);
    const source = definition.blocks.find((b) => b.id === logic.blockId);
    if (valid && source && isQuestion(source)) {
      valid = allowedOperators(source).includes(logic.operator);
      if (valid && needsValue(logic.operator)) {
        if (isChoice(source)) valid = source.options.some((option) => option.id === logic.value);
        else if (source.type === "rating") valid = /^[1-5]$/.test(logic.value ?? "");
      }
    }
    if (valid) return block;
    removed.push(block.id);
    return { ...block, logic: null };
  });
  if (removed.length === 0) return { definition, removed };
  return { definition: { ...definition, blocks }, removed };
}
