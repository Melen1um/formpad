import { z } from "zod";

/** Hard limits shared by the editor, the public form and the server. */
export const LIMITS = {
  title: 200,
  blocks: 200,
  options: 50,
  label: 500,
  help: 1000,
  placeholder: 200,
  text: 2000,
  optionLabel: 200,
  shortAnswer: 500,
  longAnswer: 10_000,
  thankYouTitle: 120,
  thankYouMessage: 1000,
} as const;

export const RATING_MAX = 5;

const blockId = z
  .string()
  .min(1)
  .max(32)
  .regex(/^[A-Za-z0-9_-]+$/);

export const CONDITION_OPERATORS = [
  "equals",
  "not_equals",
  "contains",
  "is_answered",
  "is_not_answered",
] as const;
export type ConditionOperator = (typeof CONDITION_OPERATORS)[number];

export const conditionSchema = z.object({
  blockId,
  operator: z.enum(CONDITION_OPERATORS),
  value: z.string().max(LIMITS.shortAnswer).optional(),
});
export type Condition = z.infer<typeof conditionSchema>;

const optionSchema = z.object({
  id: blockId,
  label: z.string().max(LIMITS.optionLabel),
});
export type ChoiceOption = z.infer<typeof optionSchema>;

const questionBase = {
  id: blockId,
  label: z.string().max(LIMITS.label),
  help: z.string().max(LIMITS.help).optional(),
  required: z.boolean(),
  logic: conditionSchema.nullable().optional(),
};

const placeholder = z.string().max(LIMITS.placeholder).optional();
const options = z.array(optionSchema).min(1).max(LIMITS.options);

const shortText = z.object({ ...questionBase, type: z.literal("short_text"), placeholder });
const longText = z.object({ ...questionBase, type: z.literal("long_text"), placeholder });
const email = z.object({ ...questionBase, type: z.literal("email"), placeholder });
const number = z.object({ ...questionBase, type: z.literal("number"), placeholder });
const singleChoice = z.object({ ...questionBase, type: z.literal("single_choice"), options });
const multiChoice = z.object({ ...questionBase, type: z.literal("multi_choice"), options });
const dropdown = z.object({ ...questionBase, type: z.literal("dropdown"), options });
const date = z.object({ ...questionBase, type: z.literal("date") });
const rating = z.object({ ...questionBase, type: z.literal("rating") });
const heading = z.object({
  id: blockId,
  type: z.literal("heading"),
  text: z.string().max(LIMITS.text),
});
const paragraph = z.object({
  id: blockId,
  type: z.literal("paragraph"),
  text: z.string().max(LIMITS.text),
});
const pageBreak = z.object({ id: blockId, type: z.literal("page_break") });

export const blockSchema = z.discriminatedUnion("type", [
  shortText,
  longText,
  email,
  number,
  singleChoice,
  multiChoice,
  dropdown,
  date,
  rating,
  heading,
  paragraph,
  pageBreak,
]);

export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];
export type ShortTextBlock = z.infer<typeof shortText>;
export type LongTextBlock = z.infer<typeof longText>;
export type EmailBlock = z.infer<typeof email>;
export type NumberBlock = z.infer<typeof number>;
export type SingleChoiceBlock = z.infer<typeof singleChoice>;
export type MultiChoiceBlock = z.infer<typeof multiChoice>;
export type DropdownBlock = z.infer<typeof dropdown>;
export type DateBlock = z.infer<typeof date>;
export type RatingBlock = z.infer<typeof rating>;
export type HeadingBlock = z.infer<typeof heading>;
export type ParagraphBlock = z.infer<typeof paragraph>;
export type PageBreakBlock = z.infer<typeof pageBreak>;

export type TextLikeBlock = ShortTextBlock | LongTextBlock | EmailBlock | NumberBlock;
export type ChoiceBlock = SingleChoiceBlock | MultiChoiceBlock | DropdownBlock;
export type QuestionBlock = TextLikeBlock | ChoiceBlock | DateBlock | RatingBlock;
export type ContentBlock = HeadingBlock | ParagraphBlock | PageBreakBlock;

export const QUESTION_TYPES = [
  "short_text",
  "long_text",
  "email",
  "number",
  "single_choice",
  "multi_choice",
  "dropdown",
  "date",
  "rating",
] as const satisfies readonly QuestionBlock["type"][];

export const TEXT_LIKE_TYPES = ["short_text", "long_text", "email", "number"] as const;
export const CHOICE_TYPES = ["single_choice", "multi_choice", "dropdown"] as const;

export function isQuestion(block: Block): block is QuestionBlock {
  return (QUESTION_TYPES as readonly string[]).includes(block.type);
}

export function isChoice(block: Block): block is ChoiceBlock {
  return (CHOICE_TYPES as readonly string[]).includes(block.type);
}

export function isTextLike(block: Block): block is TextLikeBlock {
  return (TEXT_LIKE_TYPES as readonly string[]).includes(block.type);
}

/** Presets of the form's look; theme.ts holds their names and colours. */
export const ACCENT_IDS = ["pine", "blue", "plum", "berry", "clay", "ochre", "olive", "ink"] as const;
export const BACKGROUND_IDS = ["white", "grey", "tint"] as const;
export const COVER_IDS = ["plain", "arcs", "sheets", "hills", "tiles"] as const;
export type AccentId = (typeof ACCENT_IDS)[number];
export type BackgroundId = (typeof BACKGROUND_IDS)[number];
export type CoverId = (typeof COVER_IDS)[number];

const themeSchema = z.object({
  accent: z.enum(ACCENT_IDS).optional(),
  background: z.enum(BACKGROUND_IDS).optional(),
  cover: z.enum(COVER_IDS).optional(),
});
export type FormTheme = z.infer<typeof themeSchema>;

export const formDefinitionSchema = z
  .object({
    version: z.literal(1),
    title: z.string().max(LIMITS.title),
    blocks: z.array(blockSchema).max(LIMITS.blocks),
    theme: themeSchema.optional(),
  })
  .superRefine((def, ctx) => {
    const seen = new Set<string>();
    def.blocks.forEach((block, index) => {
      if (seen.has(block.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate block id ${block.id}`,
          path: ["blocks", index, "id"],
        });
      }
      seen.add(block.id);
      if (isChoice(block)) {
        const optionIds = new Set<string>();
        block.options.forEach((option, optionIndex) => {
          if (optionIds.has(option.id)) {
            ctx.addIssue({
              code: "custom",
              message: `Duplicate option id ${option.id}`,
              path: ["blocks", index, "options", optionIndex, "id"],
            });
          }
          optionIds.add(option.id);
        });
      }
    });
  });

export type FormDefinition = z.infer<typeof formDefinitionSchema>;

export const formSettingsSchema = z.object({
  thankYouTitle: z.string().max(LIMITS.thankYouTitle),
  thankYouMessage: z.string().max(LIMITS.thankYouMessage),
});
export type FormSettings = z.infer<typeof formSettingsSchema>;

export const DEFAULT_SETTINGS: FormSettings = {
  thankYouTitle: "Thanks for your answers",
  thankYouMessage: "Your response has been recorded.",
};

/** A stored answer. Label and type are copied at submit time so results survive edits. */
export type AnswerValue = string | string[] | number | null;
export type AnswerSnapshot = {
  blockId: string;
  label: string;
  type: QuestionBlock["type"];
  value: AnswerValue;
  /** Choice questions: the chosen option ids, so counts survive renamed options. */
  optionIds?: string[];
};
