import { cloneBlock, convertBlock, newId } from "./blocks";
import { LIMITS, isChoice, isQuestion, type Block, type BlockType, type Condition, type FormDefinition } from "./schema";
import { compactTheme, resolveTheme, type ResolvedTheme } from "./theme";

/** Pure edits used by the editor. Each returns a new definition and never mutates. */

export function arrayMove<T>(items: readonly T[], from: number, to: number): T[] {
  const next = items.slice();
  const [item] = next.splice(from, 1);
  if (item === undefined) return next;
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item);
  return next;
}

export function setTitle(definition: FormDefinition, title: string): FormDefinition {
  return { ...definition, title: title.slice(0, LIMITS.title) };
}

/** Change the look. The default look is stored as no theme at all. */
export function setTheme(definition: FormDefinition, change: Partial<ResolvedTheme>): FormDefinition {
  const theme = compactTheme({ ...resolveTheme(definition.theme), ...change });
  const next = { ...definition };
  if (theme) next.theme = theme;
  else delete next.theme;
  return next;
}

export function mapBlock(
  definition: FormDefinition,
  id: string,
  edit: (block: Block) => Block,
): FormDefinition {
  let changed = false;
  const blocks = definition.blocks.map((block) => {
    if (block.id !== id) return block;
    const next = edit(block);
    if (next !== block) changed = true;
    return next;
  });
  return changed ? { ...definition, blocks } : definition;
}

export function insertBlock(definition: FormDefinition, index: number, block: Block): FormDefinition {
  if (definition.blocks.length >= LIMITS.blocks) return definition;
  const blocks = definition.blocks.slice();
  blocks.splice(Math.max(0, Math.min(index, blocks.length)), 0, block);
  return { ...definition, blocks };
}

export function removeBlock(definition: FormDefinition, id: string): FormDefinition {
  return { ...definition, blocks: definition.blocks.filter((block) => block.id !== id) };
}

export function duplicateBlock(
  definition: FormDefinition,
  id: string,
): { definition: FormDefinition; id: string | null } {
  const index = definition.blocks.findIndex((block) => block.id === id);
  const source = definition.blocks[index];
  if (!source || definition.blocks.length >= LIMITS.blocks) return { definition, id: null };
  const copy = cloneBlock(source);
  return { definition: insertBlock(definition, index + 1, copy), id: copy.id };
}

export function moveBlock(definition: FormDefinition, from: number, to: number): FormDefinition {
  if (from === to) return definition;
  return { ...definition, blocks: arrayMove(definition.blocks, from, to) };
}

/**
 * Change a block's type. Conditions that compare against this question's options stop
 * making sense when it stops (or starts) being a choice question, so they are removed.
 */
export function changeBlockType(definition: FormDefinition, id: string, type: BlockType): FormDefinition {
  const before = definition.blocks.find((block) => block.id === id);
  const next = mapBlock(definition, id, (block) => convertBlock(block, type));
  const after = next.blocks.find((block) => block.id === id);
  if (!before || !after || (isChoice(before) && isChoice(after)) || (!isChoice(before) && !isChoice(after))) {
    return next;
  }
  return {
    ...next,
    blocks: next.blocks.map((block) => {
      if (!isQuestion(block) || block.logic?.blockId !== id) return block;
      const copy = { ...block };
      delete copy.logic;
      return copy;
    }),
  };
}

/** Questions whose condition refers to `id`. */
export function dependentsOf(definition: FormDefinition, id: string): string[] {
  return definition.blocks.filter((block) => isQuestion(block) && block.logic?.blockId === id).map((block) => block.id);
}

export function addOption(
  definition: FormDefinition,
  blockId: string,
  afterIndex?: number,
): { definition: FormDefinition; optionId: string | null } {
  let optionId: string | null = null;
  const next = mapBlock(definition, blockId, (block) => {
    if (!isChoice(block) || block.options.length >= LIMITS.options) return block;
    optionId = newId();
    const options = block.options.slice();
    const at = afterIndex === undefined ? options.length : afterIndex + 1;
    options.splice(at, 0, { id: optionId, label: "" });
    return { ...block, options };
  });
  return { definition: next, optionId };
}

export function updateOption(
  definition: FormDefinition,
  blockId: string,
  optionId: string,
  label: string,
): FormDefinition {
  return mapBlock(definition, blockId, (block) =>
    isChoice(block)
      ? {
          ...block,
          options: block.options.map((option) =>
            option.id === optionId ? { ...option, label: label.slice(0, LIMITS.optionLabel) } : option,
          ),
        }
      : block,
  );
}

/** A choice question keeps at least one option. */
export function removeOption(definition: FormDefinition, blockId: string, optionId: string): FormDefinition {
  return mapBlock(definition, blockId, (block) =>
    isChoice(block) && block.options.length > 1
      ? { ...block, options: block.options.filter((option) => option.id !== optionId) }
      : block,
  );
}

export function moveOption(definition: FormDefinition, blockId: string, from: number, to: number): FormDefinition {
  return mapBlock(definition, blockId, (block) =>
    isChoice(block) && from !== to ? { ...block, options: arrayMove(block.options, from, to) } : block,
  );
}

/** Set a question's description; `undefined` removes the field. */
export function setHelp(definition: FormDefinition, blockId: string, help: string | undefined): FormDefinition {
  return mapBlock(definition, blockId, (block) => {
    if (!("label" in block)) return block;
    const copy = { ...block };
    if (help === undefined) delete copy.help;
    else copy.help = help.slice(0, LIMITS.help);
    return copy;
  });
}

/** Set or clear the "show only if" condition of a question. */
export function setLogic(definition: FormDefinition, blockId: string, logic: Condition | null): FormDefinition {
  return mapBlock(definition, blockId, (block) => {
    if (!("label" in block)) return block;
    const copy = { ...block };
    if (logic) copy.logic = logic;
    else delete copy.logic;
    return copy;
  });
}

/** A sensible first condition: the nearest question above, "is" its first option or "is answered". */
export function defaultCondition(definition: FormDefinition, blockId: string): Condition | null {
  const index = definition.blocks.findIndex((block) => block.id === blockId);
  for (let i = index - 1; i >= 0; i--) {
    const source = definition.blocks[i];
    if (!source || !isQuestion(source)) continue;
    if (isChoice(source)) {
      const first = source.options[0];
      if (first) return { blockId: source.id, operator: "equals", value: first.id };
    }
    return { blockId: source.id, operator: "is_answered" };
  }
  return null;
}
