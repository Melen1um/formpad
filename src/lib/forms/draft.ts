import { z } from "zod";
import { createBlock, newId } from "./blocks";
import { sanitizeLogic } from "./logic";
import {
  ACCENT_IDS,
  CHOICE_TYPES,
  COVER_IDS,
  DEFAULT_SETTINGS,
  LIMITS,
  QUESTION_TYPES,
  formDefinitionSchema,
  isChoice,
  isQuestion,
  type Block,
  type ChoiceOption,
  type FormDefinition,
  type FormSettings,
  type QuestionBlock,
} from "./schema";
import { compactTheme } from "./theme";

/**
 * What the AI model is asked to return. It is flatter than a form definition: no ids, and
 * conditions name the question and the option by their text. `buildDraft` turns it into a
 * real definition and drops whatever does not hold together.
 */
export const draftSchema = z.object({
  usable: z.boolean().describe("false when the request does not describe a form that people could fill in"),
  title: z.string().describe("Short form title, without the word form unless it is natural"),
  intro: z.string().describe("One or two sentences for the respondent, or an empty string"),
  accent: z.enum(ACCENT_IDS),
  cover: z.enum(COVER_IDS),
  thankYouTitle: z.string(),
  thankYouMessage: z.string(),
  steps: z.array(
    z.object({
      heading: z.string().describe("Section title, or an empty string when there is only one step"),
      questions: z.array(
        z.object({
          type: z.enum(QUESTION_TYPES),
          label: z.string(),
          help: z.string().describe("Short hint, or an empty string"),
          required: z.boolean(),
          options: z.array(z.string()).describe("For single_choice, multi_choice and dropdown; otherwise empty"),
          showIfQuestion: z.string().describe("Exact label of an earlier choice question, or an empty string"),
          showIfAnswer: z.string().describe("Exact option of that question, or an empty string"),
        }),
      ),
    }),
  ),
});
export type Draft = z.infer<typeof draftSchema>;

const MAX_QUESTIONS = 30;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const clean = (text: string, max: number) => text.replace(/\s+/g, " ").trim().slice(0, max).trim();

function toOptions(labels: string[]): ChoiceOption[] {
  const unique: string[] = [];
  for (const label of labels.map((text) => clean(text, LIMITS.optionLabel))) {
    if (label && !unique.some((known) => same(known, label))) unique.push(label);
  }
  return unique.slice(0, LIMITS.options).map((label) => ({ id: newId(), label }));
}

/** A valid form from the model's answer, or null when there is nothing to build from. */
export function buildDraft(draft: Draft): { definition: FormDefinition; settings: FormSettings } | null {
  if (!draft.usable) return null;
  const blocks: Block[] = [];
  const questions: QuestionBlock[] = [];
  const intro = clean(draft.intro, LIMITS.text);
  if (intro) blocks.push({ id: newId(), type: "paragraph", text: intro });

  for (const step of draft.steps) {
    const stepBlocks: Block[] = [];
    for (const item of step.questions) {
      const label = clean(item.label, LIMITS.label);
      if (!label || questions.length >= MAX_QUESTIONS) continue;
      const options = toOptions(item.options);
      const needsOptions = (CHOICE_TYPES as readonly string[]).includes(item.type);
      // A choice without options is a question with a free answer.
      const block = createBlock(needsOptions && options.length === 0 ? "short_text" : item.type);
      if (!isQuestion(block)) continue;
      block.label = label;
      block.required = item.required;
      if (isChoice(block)) block.options = options;
      const help = clean(item.help, LIMITS.help);
      if (help) block.help = help;

      const source = item.showIfQuestion.trim() ? questions.find((q) => same(q.label, item.showIfQuestion)) : undefined;
      const option =
        source && isChoice(source) ? source.options.find((o) => same(o.label, item.showIfAnswer)) : undefined;
      if (source && option) block.logic = { blockId: source.id, operator: "equals", value: option.id };

      questions.push(block);
      stepBlocks.push(block);
    }
    if (stepBlocks.length === 0) continue;
    if (blocks.some(isQuestion)) blocks.push({ id: newId(), type: "page_break" });
    const heading = clean(step.heading, LIMITS.text);
    if (heading) blocks.push({ id: newId(), type: "heading", text: heading });
    blocks.push(...stepBlocks);
  }
  if (questions.length === 0) return null;

  const theme = compactTheme({ accent: draft.accent, background: "white", cover: draft.cover });
  const parsed = formDefinitionSchema.safeParse({
    version: 1,
    title: clean(draft.title, LIMITS.title),
    blocks,
    ...(theme ? { theme } : {}),
  });
  if (!parsed.success) return null;
  return {
    definition: sanitizeLogic(parsed.data).definition,
    settings: {
      thankYouTitle: clean(draft.thankYouTitle, LIMITS.thankYouTitle) || DEFAULT_SETTINGS.thankYouTitle,
      thankYouMessage: clean(draft.thankYouMessage, LIMITS.thankYouMessage) || DEFAULT_SETTINGS.thankYouMessage,
    },
  };
}
