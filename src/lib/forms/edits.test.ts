import { describe, expect, it } from "vitest";
import { createBlock } from "./blocks";
import {
  addOption,
  defaultCondition,
  dependentsOf,
  setLogic,
  arrayMove,
  changeBlockType,
  duplicateBlock,
  insertBlock,
  moveBlock,
  moveOption,
  removeBlock,
  removeOption,
  setTitle,
  updateOption,
} from "./edits";
import type { FormDefinition } from "./schema";

const choice = {
  id: "c",
  type: "single_choice" as const,
  label: "Pick",
  required: false,
  options: [
    { id: "o1", label: "One" },
    { id: "o2", label: "Two" },
  ],
};
const text = { id: "t", type: "short_text" as const, label: "Name", required: true };
const base: FormDefinition = { version: 1, title: "", blocks: [text, choice] };

describe("edits", () => {
  it("moves items in arrays", () => {
    expect(arrayMove([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(arrayMove([1, 2, 3], 2, 0)).toEqual([3, 1, 2]);
  });

  it("never mutates the input", () => {
    const frozen = structuredClone(base);
    insertBlock(base, 0, createBlock("email"));
    removeBlock(base, "t");
    moveBlock(base, 0, 1);
    updateOption(base, "c", "o1", "Uno");
    expect(base).toEqual(frozen);
  });

  it("returns the same object when nothing changes", () => {
    expect(updateOption(base, "missing", "o1", "x")).toBe(base);
    expect(moveBlock(base, 1, 1)).toBe(base);
  });

  it("inserts, duplicates and removes blocks", () => {
    const withEmail = insertBlock(base, 1, createBlock("email"));
    expect(withEmail.blocks.map((b) => b.type)).toEqual(["short_text", "email", "single_choice"]);
    const { definition, id } = duplicateBlock(base, "c");
    expect(definition.blocks).toHaveLength(3);
    expect(definition.blocks[2]?.id).toBe(id);
    expect(removeBlock(base, "t").blocks.map((b) => b.id)).toEqual(["c"]);
  });

  it("edits options and keeps at least one", () => {
    const { definition, optionId } = addOption(base, "c", 0);
    const block = definition.blocks[1];
    expect(block && "options" in block && block.options.map((o) => o.id)).toEqual(["o1", optionId, "o2"]);
    const single = removeOption(removeOption(base, "c", "o1"), "c", "o2");
    const left = single.blocks[1];
    expect(left && "options" in left && left.options).toHaveLength(1);
    const moved = moveOption(base, "c", 0, 1).blocks[1];
    expect(moved && "options" in moved && moved.options.map((o) => o.id)).toEqual(["o2", "o1"]);
  });

  it("changes type and caps the title", () => {
    expect(changeBlockType(base, "t", "email").blocks[0]).toMatchObject({ id: "t", type: "email", label: "Name" });
    expect(setTitle(base, "x".repeat(300)).title).toHaveLength(200);
  });

  it("sets, replaces and clears a condition", () => {
    const condition = defaultCondition(base, "c");
    expect(condition).toEqual({ blockId: "t", operator: "is_answered" });
    const withLogic = setLogic(base, "c", condition);
    expect(withLogic.blocks[1]).toMatchObject({ logic: condition });
    expect(setLogic(withLogic, "c", null).blocks[1]).not.toHaveProperty("logic");
    expect(defaultCondition(base, "t")).toBeNull();
  });

  it("defaults to the first option of a choice question above", () => {
    const def: FormDefinition = { ...base, blocks: [choice, text] };
    expect(defaultCondition(def, "t")).toEqual({ blockId: "c", operator: "equals", value: "o1" });
  });

  it("drops conditions on a question that stops being a choice question", () => {
    const dependent = { id: "d", type: "short_text" as const, label: "Why", required: false, logic: { blockId: "c", operator: "equals" as const, value: "o1" } };
    const def: FormDefinition = { ...base, blocks: [choice, dependent] };
    expect(dependentsOf(def, "c")).toEqual(["d"]);
    expect(changeBlockType(def, "c", "dropdown").blocks[1]).toHaveProperty("logic");
    expect(changeBlockType(def, "c", "short_text").blocks[1]).not.toHaveProperty("logic");
  });
});
