import { describe, expect, it } from "vitest";
import { cloneBlock, convertBlock, createBlock, filterBlockTypes, formIntro, BLOCK_ORDER } from "./blocks";
import { hasUnpublishedChanges, formStatus, stableStringify } from "./compare";
import { csvCell, resultsToCsv, toCsv } from "./csv";
import { computeVisibility, conditionProblems, getPages, sanitizeLogic, evaluateCondition } from "./logic";
import { buildResultsTable, completionRate, summarize, type SubmissionRecord } from "./results";
import { formDefinitionSchema, type Block, type FormDefinition, type QuestionBlock } from "./schema";
import { validateAnswers, validateField, validateSubmission } from "./validate";

const q = <T extends Block>(block: T) => block;

const choice = q({
  id: "fruit",
  type: "single_choice",
  label: "Favourite fruit",
  required: true,
  options: [
    { id: "apple", label: "Apple" },
    { id: "pear", label: "Pear" },
  ],
});
const checkboxes = q({
  id: "tags",
  type: "multi_choice",
  label: "Tags",
  required: false,
  options: [
    { id: "a", label: "Alpha" },
    { id: "b", label: "Beta" },
    { id: "c", label: "Gamma" },
  ],
});
const why = q({
  id: "why",
  type: "long_text",
  label: "Why apples?",
  required: true,
  logic: { blockId: "fruit", operator: "equals", value: "apple" },
});

function def(blocks: Block[]): FormDefinition {
  return { version: 1, title: "Test", blocks };
}

describe("schema", () => {
  it("accepts every default block", () => {
    const blocks = BLOCK_ORDER.map((type) => createBlock(type));
    expect(formDefinitionSchema.safeParse(def(blocks)).success).toBe(true);
  });

  it("rejects duplicate block ids", () => {
    const a = createBlock("short_text");
    const result = formDefinitionSchema.safeParse(def([a, { ...a }]));
    expect(result.success).toBe(false);
  });

  it("rejects a choice question without options", () => {
    const result = formDefinitionSchema.safeParse(def([{ ...choice, options: [] }]));
    expect(result.success).toBe(false);
  });

  it("rejects unknown block types and oversized labels", () => {
    expect(
      formDefinitionSchema.safeParse(def([{ id: "x", type: "file" } as unknown as Block])).success,
    ).toBe(false);
    expect(
      formDefinitionSchema.safeParse(
        def([{ id: "x", type: "short_text", label: "a".repeat(501), required: false }]),
      ).success,
    ).toBe(false);
  });
});

describe("blocks", () => {
  it("clones with new ids for the block and its options", () => {
    const copy = cloneBlock(choice);
    expect(copy.id).not.toBe(choice.id);
    expect("options" in copy && copy.options.map((o) => o.id)).not.toEqual(
      choice.options.map((o) => o.id),
    );
  });

  it("keeps label, required and options when converting between choice types", () => {
    const converted = convertBlock(choice, "dropdown");
    expect(converted).toMatchObject({ id: "fruit", type: "dropdown", label: "Favourite fruit", required: true });
    expect("options" in converted && converted.options).toEqual(choice.options);
  });

  it("drops options when converting a choice to text", () => {
    const converted = convertBlock(choice, "short_text");
    expect(converted).not.toHaveProperty("options");
    expect(converted).toMatchObject({ label: "Favourite fruit" });
  });
});

describe("logic", () => {
  it("shows a question only when its condition holds", () => {
    const form = def([choice, why]);
    expect(computeVisibility(form, {}).has("why")).toBe(false);
    expect(computeVisibility(form, { fruit: "pear" }).has("why")).toBe(false);
    expect(computeVisibility(form, { fruit: "apple" }).has("why")).toBe(true);
  });

  it("cascades hiding when the source is hidden", () => {
    const third = q({
      id: "third",
      type: "short_text",
      label: "Third",
      required: false,
      logic: { blockId: "why", operator: "is_answered" },
    });
    const form = def([choice, why, third]);
    // "why" has an answer but is hidden, so "third" must stay hidden.
    expect(computeVisibility(form, { fruit: "pear", why: "text" }).has("third")).toBe(false);
    expect(computeVisibility(form, { fruit: "apple", why: "text" }).has("third")).toBe(true);
  });

  const cases: [QuestionBlock, Parameters<typeof evaluateCondition>[0], string | string[] | undefined, boolean][] = [
    [checkboxes, { blockId: "tags", operator: "equals", value: "b" }, ["a", "b"], true],
    [checkboxes, { blockId: "tags", operator: "contains", value: "c" }, ["a"], false],
    [checkboxes, { blockId: "tags", operator: "not_equals", value: "c" }, undefined, false],
    [checkboxes, { blockId: "tags", operator: "not_equals", value: "c" }, ["a"], true],
    [
      { id: "n", type: "number", label: "", required: false },
      { blockId: "n", operator: "equals", value: "3" },
      "3.0",
      true,
    ],
    [
      { id: "t", type: "short_text", label: "", required: false },
      { blockId: "t", operator: "contains", value: "york" },
      "New York",
      true,
    ],
    [
      { id: "t", type: "short_text", label: "", required: false },
      { blockId: "t", operator: "equals", value: "yes" },
      "  YES ",
      true,
    ],
    [
      { id: "t", type: "short_text", label: "", required: false },
      { blockId: "t", operator: "is_not_answered" },
      "   ",
      true,
    ],
  ];
  it.each(cases)("evaluates %#", (source, condition, value, expected) => {
    expect(evaluateCondition(condition, source, value)).toBe(expected);
  });

  it("splits pages at page breaks and drops empty pages", () => {
    const pages = getPages(
      def([
        { id: "p0", type: "page_break" },
        choice,
        { id: "p1", type: "page_break" },
        { id: "p2", type: "page_break" },
        why,
      ]),
    );
    expect(pages.map((page) => page.map((b) => b.id))).toEqual([["fruit"], ["why"]]);
  });

  it("removes conditions whose comparison no longer fits the source", () => {
    const rating = q({ id: "stars", type: "rating", label: "Stars", required: false });
    const containsOnRating = def([rating, { ...why, logic: { blockId: "stars", operator: "contains", value: "abc" } }]);
    expect(sanitizeLogic(containsOnRating).removed).toEqual(["why"]);
    const badStar = def([rating, { ...why, logic: { blockId: "stars", operator: "equals", value: "9" } }]);
    expect(sanitizeLogic(badStar).removed).toEqual(["why"]);
  });

  it("flags unfinished conditions for publishing", () => {
    const num = q({ id: "n", type: "number", label: "N", required: false });
    const text = q({ id: "t", type: "short_text", label: "T", required: false });
    expect(conditionProblems(def([text, { ...why, logic: { blockId: "t", operator: "equals", value: " " } }]))).toEqual([
      { blockId: "why", message: "needs a value to compare with" },
    ]);
    expect(conditionProblems(def([num, { ...why, logic: { blockId: "n", operator: "equals", value: "abc" } }]))).toEqual([
      { blockId: "why", message: "needs a number to compare with" },
    ]);
    expect(conditionProblems(def([choice, why]))).toEqual([]);
  });

  it("removes conditions that point below, to missing blocks or to deleted options", () => {
    const below = def([why, choice]);
    expect(sanitizeLogic(below).removed).toEqual(["why"]);
    const missingOption = def([choice, { ...why, logic: { blockId: "fruit", operator: "equals", value: "kiwi" } }]);
    expect(sanitizeLogic(missingOption).removed).toEqual(["why"]);
    const fine = def([choice, why]);
    expect(sanitizeLogic(fine)).toEqual({ definition: fine, removed: [] });
  });
});

describe("validation", () => {
  const field = (block: QuestionBlock, value: string | string[] | undefined) =>
    validateField(block, value);
  const base = { id: "x", label: "X", required: true } as const;

  it("requires answers for required questions only", () => {
    expect(field({ ...base, type: "short_text" }, " ")).toEqual({ ok: false, error: "This question is required" });
    expect(field({ ...base, required: false, type: "short_text" }, "")).toEqual({ ok: true, value: null });
  });

  it("validates each type", () => {
    expect(field({ ...base, type: "email" }, "a@b.co")).toEqual({ ok: true, value: "a@b.co" });
    expect(field({ ...base, type: "email" }, "nope")).toMatchObject({ ok: false });
    expect(field({ ...base, type: "number" }, "3,5")).toEqual({ ok: true, value: 3.5 });
    expect(field({ ...base, type: "number" }, "3e9")).toMatchObject({ ok: false });
    expect(field({ ...base, type: "date" }, "2026-02-30")).toMatchObject({ ok: false });
    expect(field({ ...base, type: "date" }, "2026-02-28")).toEqual({ ok: true, value: "2026-02-28" });
    expect(field({ ...base, type: "rating" }, "6")).toMatchObject({ ok: false });
    expect(field({ ...base, type: "rating" }, "4")).toEqual({ ok: true, value: 4 });
    expect(field({ ...base, type: "short_text" }, "a".repeat(501))).toMatchObject({ ok: false });
    expect(field(choice, "kiwi")).toMatchObject({ ok: false });
    expect(field(choice, "pear")).toEqual({ ok: true, value: "pear" });
    expect(field({ ...checkboxes, required: true }, [])).toMatchObject({ ok: false });
    expect(field(checkboxes, ["c", "a", "a"])).toEqual({ ok: true, value: ["a", "c"] });
    expect(field(checkboxes, ["zzz"])).toMatchObject({ ok: false });
  });

  it("skips hidden required questions and limits to the current step", () => {
    const form = def([choice, why]);
    expect(validateAnswers(form, { fruit: "pear" })).toEqual({ ok: true, values: { fruit: "pear" } });
    expect(validateAnswers(form, { fruit: "apple" })).toEqual({ ok: false, errors: { why: "This question is required" } });
    expect(validateAnswers(form, {}, new Set(["why"]))).toEqual({ ok: true, values: {} });
  });

  it("builds snapshots with option labels and without hidden answers", () => {
    const form = def([choice, why, checkboxes]);
    const result = validateSubmission(form, { fruit: "pear", why: "sneaky", tags: ["b"] });
    expect(result).toEqual({
      ok: true,
      answers: [
        { blockId: "fruit", label: "Favourite fruit", type: "single_choice", value: "Pear", optionIds: ["pear"] },
        { blockId: "tags", label: "Tags", type: "multi_choice", value: ["Beta"], optionIds: ["b"] },
      ],
    });
  });

  it("rejects malformed input", () => {
    expect(validateSubmission(def([choice]), "not an object")).toMatchObject({ ok: false });
    expect(validateSubmission(def([choice]), { fruit: { $gt: "" } })).toMatchObject({ ok: false });
  });
});

describe("results", () => {
  const form = def([choice, checkboxes]);
  const submissions: SubmissionRecord[] = [
    {
      id: "s2",
      createdAt: new Date("2026-12-02T10:00:00Z"),
      answers: [
        { blockId: "fruit", label: "Favourite fruit", type: "single_choice", value: "Apple" },
        { blockId: "tags", label: "Tags", type: "multi_choice", value: ["Alpha", "Gamma"] },
      ],
    },
    {
      id: "s1",
      createdAt: new Date("2026-12-01T09:05:00Z"),
      answers: [
        { blockId: "fruit", label: "Favourite fruit", type: "single_choice", value: "Banana" },
        { blockId: "old", label: "Old question", type: "short_text", value: "=SUM(A1)" },
      ],
    },
  ];

  it("adds removed questions after current ones", () => {
    const { columns, rows } = buildResultsTable(form, submissions);
    expect(columns.map((c) => [c.blockId, c.removed])).toEqual([
      ["fruit", false],
      ["tags", false],
      ["old", true],
    ]);
    expect(rows[0]?.cells).toEqual(["Apple", "Alpha; Gamma", ""]);
  });

  it("counts options, including removed ones", () => {
    const [fruit, tags] = summarize(form, submissions);
    expect(fruit?.counts).toEqual([
      { label: "Apple", count: 1 },
      { label: "Pear", count: 0 },
      { label: "Removed options", count: 1 },
    ]);
    expect(tags?.answered).toBe(1);
  });

  it("counts by option id, so renamed options keep their answers", () => {
    const renamed = def([{ ...choice, options: [{ id: "apple", label: "Green apple" }, { id: "pear", label: "Pear" }] }]);
    const withIds: SubmissionRecord[] = [
      {
        id: "s3",
        createdAt: new Date(),
        answers: [{ blockId: "fruit", label: "Favourite fruit", type: "single_choice", value: "Apple", optionIds: ["apple"] }],
      },
    ];
    expect(summarize(renamed, withIds)[0]?.counts).toEqual([
      { label: "Green apple", count: 1 },
      { label: "Pear", count: 0 },
    ]);
  });

  it("writes safe CSV", () => {
    const { columns, rows } = buildResultsTable(form, submissions);
    const csv = resultsToCsv(columns, rows);
    expect(csv.startsWith("﻿Submitted at,Favourite fruit,Tags,Old question (removed)\r\n")).toBe(true);
    expect(csv).toContain("2026-12-01 09:05 UTC,Banana,,'=SUM(A1)");
    expect(csvCell('say "hi", ok')).toBe('"say ""hi"", ok"');
    expect(csvCell("-5")).toBe("-5");
    expect(csvCell("Привет")).toBe("Привет");
    expect(toCsv([["a"]])).toBe("﻿a\r\n");
  });

  it("computes completion rate", () => {
    expect(completionRate(0, 0)).toBeNull();
    expect(completionRate(10, 4)).toBe(0.4);
    expect(completionRate(1, 3)).toBe(1);
  });
});

describe("compare", () => {
  it("ignores key order and empty fields", () => {
    expect(stableStringify({ b: 1, a: null, c: [1, { y: 2, x: undefined }] })).toBe('{"b":1,"c":[1,{"y":2}]}');
  });

  it("detects unpublished changes", () => {
    const draft = def([choice]);
    expect(hasUnpublishedChanges(draft, null)).toBe(false);
    expect(hasUnpublishedChanges(draft, structuredClone(draft))).toBe(false);
    expect(hasUnpublishedChanges({ ...draft, title: "New" }, draft)).toBe(true);
    expect(formStatus({ isPublished: false, isClosed: false })).toBe("draft");
    expect(formStatus({ isPublished: true, isClosed: true })).toBe("closed");
  });
});

describe("link preview text", () => {
  const text = (id: string, value: string) => ({ id, type: "paragraph" as const, text: value });

  it("uses the text before the first question", () => {
    expect(formIntro(def([text("a", " Two minutes,\n five questions. "), choice, text("b", "Later")]))).toBe(
      "Two minutes, five questions.",
    );
    expect(formIntro(def([choice, text("b", "Later")]))).toBe("");
  });

  it("shortens long text at a word", () => {
    const intro = formIntro(def([text("a", "word ".repeat(60))]), 40);
    expect(intro.length).toBeLessThanOrEqual(40);
    expect(intro).toMatch(/word\.\.\.$/);
  });
});

describe("block picker search", () => {
  it("ranks names over keywords and ignores hints", () => {
    expect(filterBlockTypes("check")[0]).toBe("multi_choice");
    expect(filterBlockTypes("check")).not.toContain("email");
    expect(filterBlockTypes("ema")[0]).toBe("email");
    expect(filterBlockTypes("page")[0]).toBe("page_break");
    expect(filterBlockTypes("page break")).toEqual(["page_break"]);
    expect(filterBlockTypes("rat")[0]).toBe("rating");
    expect(filterBlockTypes("zzz")).toEqual([]);
  });
});
