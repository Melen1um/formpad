import { describe, expect, it } from "vitest";
import { buildDraft, type Draft } from "./draft";
import { conditionProblems } from "./logic";
import { formDefinitionSchema, isChoice, isQuestion } from "./schema";

type Question = Draft["steps"][number]["questions"][number];
const question = (over: Partial<Question>): Question => ({
  type: "short_text",
  label: "Name",
  help: "",
  required: false,
  options: [],
  showIfQuestion: "",
  showIfAnswer: "",
  ...over,
});
const draft = (over: Partial<Draft>): Draft => ({
  usable: true,
  title: "Workshop",
  intro: "",
  accent: "blue",
  cover: "arcs",
  thankYouTitle: "See you there",
  thankYouMessage: "We will write to you.",
  steps: [{ heading: "", questions: [question({})] }],
  ...over,
});

describe("buildDraft", () => {
  it("builds steps, options and a condition that works", () => {
    const result = buildDraft(
      draft({
        intro: "Two  days,\nfour sessions.",
        steps: [
          {
            heading: "About you",
            questions: [
              question({ label: "Email", type: "email", required: true }),
              question({
                label: "Will you stay for dinner?",
                type: "single_choice",
                options: ["Yes", "No", "yes", " "],
              }),
              question({
                label: "Diet",
                type: "short_text",
                showIfQuestion: "will you stay for dinner?",
                showIfAnswer: "YES",
              }),
            ],
          },
          {
            heading: "Sessions",
            questions: [question({ label: "Pick sessions", type: "multi_choice", options: ["A", "B"] })],
          },
        ],
      }),
    );
    const blocks = result?.definition.blocks ?? [];
    expect(blocks.map((block) => block.type)).toEqual([
      "paragraph",
      "heading",
      "email",
      "single_choice",
      "short_text",
      "page_break",
      "heading",
      "multi_choice",
    ]);
    const dinner = blocks.find((block) => block.type === "single_choice");
    const diet = blocks.find((block) => block.type === "short_text");
    if (!dinner || !isChoice(dinner) || !diet || !isQuestion(diet)) throw new Error("missing question");
    expect(dinner.options.map((option) => option.label)).toEqual(["Yes", "No"]);
    expect(diet.logic).toEqual({ blockId: dinner.id, operator: "equals", value: dinner.options[0]?.id });
    expect(result && formDefinitionSchema.safeParse(result.definition).success).toBe(true);
    expect(result && conditionProblems(result.definition)).toEqual([]);
    expect(result?.definition.theme).toEqual({ accent: "blue", cover: "arcs" });
  });

  it("repairs what does not hold together", () => {
    const result = buildDraft(
      draft({
        title: "x".repeat(500),
        thankYouTitle: " ",
        steps: [
          { heading: "Empty step", questions: [question({ label: "  " })] },
          {
            heading: "",
            questions: [
              question({ label: "Colour", type: "dropdown", options: [] }),
              question({ label: "Why", showIfQuestion: "A question that is not there", showIfAnswer: "Yes" }),
              question({ label: "Later", showIfQuestion: "Colour", showIfAnswer: "Red" }),
            ],
          },
        ],
      }),
    );
    expect(result?.definition.title).toHaveLength(200);
    expect(result?.settings.thankYouTitle).toBe("Thanks for your answers");
    const blocks = result?.definition.blocks ?? [];
    expect(blocks.map((block) => block.type)).toEqual(["short_text", "short_text", "short_text"]);
    expect(blocks.every((block) => isQuestion(block) && !block.logic)).toBe(true);
  });

  it("limits the number of questions", () => {
    const many = Array.from({ length: 80 }, (_, i) => question({ label: `Question ${i}` }));
    expect(buildDraft(draft({ steps: [{ heading: "", questions: many }] }))?.definition.blocks).toHaveLength(30);
  });

  it("gives up when there is no form in the answer", () => {
    expect(buildDraft(draft({ usable: false }))).toBeNull();
    expect(buildDraft(draft({ steps: [] }))).toBeNull();
  });
});
