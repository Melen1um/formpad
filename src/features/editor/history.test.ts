import { describe, expect, it } from "vitest";
import { createBlock, emptyDefinition } from "@/lib/forms/blocks";
import { insertBlock, removeBlock, setTitle } from "@/lib/forms/edits";
import type { FormDefinition } from "@/lib/forms/schema";
import { EditHistory } from "./history";

function setup() {
  let time = 0;
  const history = new EditHistory(() => time);
  let current = emptyDefinition("");
  return {
    history,
    wait: (ms: number) => (time += ms),
    edit(change: (d: FormDefinition) => FormDefinition) {
      const next = change(current);
      history.record(current, next);
      current = next;
    },
    undo: () => (current = history.undo(current) ?? current),
    redo: () => (current = history.redo(current) ?? current),
    get current() {
      return current;
    },
  };
}

describe("EditHistory", () => {
  it("has nothing to undo at first", () => {
    const s = setup();
    expect(s.history.canUndo).toBe(false);
    expect(s.history.undo(s.current)).toBeNull();
    expect(s.history.redo(s.current)).toBeNull();
  });

  it("takes quick typing as one step and a pause as a new one", () => {
    const s = setup();
    for (const title of ["H", "He", "Hel"]) {
      s.edit((d) => setTitle(d, title));
      s.wait(100);
    }
    s.wait(2000);
    s.edit((d) => setTitle(d, "Hello"));
    s.undo();
    expect(s.current.title).toBe("Hel");
    s.undo();
    expect(s.current.title).toBe("");
    s.redo();
    s.redo();
    expect(s.current.title).toBe("Hello");
    expect(s.history.canRedo).toBe(false);
  });

  it("gives every added or removed block its own step, also in the middle of typing", () => {
    const s = setup();
    const block = createBlock("email");
    s.edit((d) => setTitle(d, "Title"));
    s.edit((d) => insertBlock(d, 0, block));
    s.edit((d) => setTitle(d, "Title!"));
    s.edit((d) => removeBlock(d, block.id));
    s.undo();
    expect(s.current.blocks).toEqual([block]);
    s.undo();
    expect(s.current.title).toBe("Title");
    s.undo();
    expect(s.current.blocks).toEqual([]);
  });

  it("forgets what was undone after a new edit", () => {
    const s = setup();
    s.edit((d) => setTitle(d, "One"));
    s.undo();
    s.edit((d) => setTitle(d, "Two"));
    expect(s.history.canRedo).toBe(false);
  });
});
