import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasUnpublishedChanges } from "./compare";
import { emptyDefinition } from "./blocks";
import { setTheme } from "./edits";
import { conditionProblems, sanitizeLogic } from "./logic";
import { ACCENT_IDS, BACKGROUND_IDS, formDefinitionSchema, formSettingsSchema, isChoice, isQuestion } from "./schema";
import { TEMPLATES, findTemplate } from "./templates";
import { mix, themeColors, themeVariables } from "./theme";

function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe("theme", () => {
  it("measures contrast correctly", () => {
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });

  it("keeps text readable in every combination", () => {
    // The text colours used on a form, straight from globals.css.
    const css = readFileSync("src/app/globals.css", "utf8");
    const texts = ["ink", "ink-soft", "muted", "faint", "danger"].map((name) => {
      const value = css.match(new RegExp(`--color-${name}: (#[0-9a-f]{6});`))?.[1];
      if (!value) throw new Error(`No colour ${name}`);
      return value;
    });
    for (const accent of ACCENT_IDS) {
      for (const background of BACKGROUND_IDS) {
        const colors = themeColors({ accent, background });
        const name = `${accent} on ${background}`;
        expect(contrast("#ffffff", colors.accent), `button, ${name}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast("#ffffff", colors.accentStrong), `button hover, ${name}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(colors.accent, colors.page), `accent, ${name}`).toBeGreaterThanOrEqual(4.5);
        for (const text of texts) {
          expect(contrast(text, colors.page), `${text}, ${name}`).toBeGreaterThanOrEqual(4.5);
        }
        expect(contrast("#1a1d21", colors.accentSoft), `chosen option, ${name}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("mixes colours", () => {
    expect(mix("#000000", "#ffffff", 0)).toBe("#ffffff");
    expect(mix("#000000", "#ffffff", 1)).toBe("#000000");
    expect(mix("#ff0000", "#ffffff", 0.5)).toBe("#ff8080");
  });

  it("falls back to the default look", () => {
    expect(themeVariables(undefined)).toEqual(themeVariables({ accent: "pine", background: "white" }));
  });
});

describe("setTheme", () => {
  const published = emptyDefinition("Form");

  it("changes one thing at a time and never mutates", () => {
    const blue = setTheme(published, { accent: "blue" });
    const both = setTheme(blue, { cover: "arcs" });
    expect(published.theme).toBeUndefined();
    expect(blue.theme).toEqual({ accent: "blue" });
    expect(both.theme).toEqual({ accent: "blue", cover: "arcs" });
    expect(hasUnpublishedChanges(both, published)).toBe(true);
  });

  it("leaves no trace after going back to the default", () => {
    const changed = setTheme(published, { accent: "clay", background: "tint", cover: "hills" });
    const back = setTheme(changed, { accent: "pine", background: "white", cover: null });
    expect("theme" in back).toBe(false);
    expect(hasUnpublishedChanges(back, published)).toBe(false);
  });

  it("accepts known presets only", () => {
    expect(formDefinitionSchema.safeParse({ ...published, theme: { accent: "blue" } }).success).toBe(true);
    expect(formDefinitionSchema.safeParse({ ...published, theme: { accent: "url(evil)" } }).success).toBe(false);
  });
});

describe("templates", () => {
  it.each(TEMPLATES.map((template) => [template.id, template] as const))(
    "%s can be published as it is",
    (_, template) => {
      const parsed = formDefinitionSchema.safeParse(template.definition);
      expect(parsed.success).toBe(true);
      // Nothing is stripped, no condition is dropped or incomplete.
      expect(parsed.data).toEqual(template.definition);
      expect(sanitizeLogic(template.definition).removed).toEqual([]);
      expect(conditionProblems(template.definition)).toEqual([]);
      expect(formSettingsSchema.safeParse(template.settings).success).toBe(true);
      expect(template.definition.title.trim()).not.toBe("");
      const questions = template.definition.blocks.filter(isQuestion);
      expect(questions.length).toBeGreaterThanOrEqual(4);
      for (const question of questions) {
        expect(question.label.trim()).not.toBe("");
        if (isChoice(question)) expect(question.options.every((option) => option.label.trim())).toBe(true);
      }
    },
  );

  it("are found by id, anything else is a blank form", () => {
    expect(new Set(TEMPLATES.map((template) => template.id)).size).toBe(TEMPLATES.length);
    expect(findTemplate("webinar")?.definition.title).toBe("Save your seat");
    for (const unknown of [null, undefined, "", "nope", 3]) expect(findTemplate(unknown)).toBeNull();
  });
});
