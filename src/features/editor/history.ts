import type { FormDefinition } from "@/lib/forms/schema";

/**
 * Undo and redo for the editor. Definitions are never mutated, so a step is just the
 * version from before the edit. Quick typing in one go counts as a single step; adding,
 * removing or moving a block always gets its own.
 */
const TYPING_PAUSE = 800;
const MAX_STEPS = 100;

export class EditHistory {
  private past: FormDefinition[] = [];
  private future: FormDefinition[] = [];
  private lastEdit = -Infinity;

  constructor(private readonly now: () => number = Date.now) {}

  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }

  /** Call with the version before and after an edit. */
  record(before: FormDefinition, after: FormDefinition) {
    const at = this.now();
    const sameStep = at - this.lastEdit < TYPING_PAUSE && this.past.length > 0 && !structureChanged(before, after);
    if (!sameStep) this.past = [...this.past.slice(-(MAX_STEPS - 1)), before];
    this.future = [];
    // After a structural edit the next typing starts a new step.
    this.lastEdit = structureChanged(before, after) ? -Infinity : at;
  }

  undo(current: FormDefinition): FormDefinition | null {
    const previous = this.past.at(-1);
    if (!previous) return null;
    this.past = this.past.slice(0, -1);
    this.future = [...this.future, current];
    this.lastEdit = -Infinity;
    return previous;
  }

  redo(current: FormDefinition): FormDefinition | null {
    const next = this.future.at(-1);
    if (!next) return null;
    this.future = this.future.slice(0, -1);
    this.past = [...this.past, current];
    this.lastEdit = -Infinity;
    return next;
  }
}

function structureChanged(a: FormDefinition, b: FormDefinition): boolean {
  return a.blocks.length !== b.blocks.length || a.blocks.some((block, index) => block.id !== b.blocks[index]?.id);
}
