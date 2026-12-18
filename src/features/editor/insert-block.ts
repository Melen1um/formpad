import { createBlock } from "@/lib/forms/blocks";
import { insertBlock } from "@/lib/forms/edits";
import { isChoice, type Block, type BlockType, type FormDefinition } from "@/lib/forms/schema";
import { focusKey } from "./focus";

/** Build a block with an optional starting text and say where the caret should go next. */
export function buildBlock(type: BlockType, text: string): { block: Block; focus: string } {
  const block = createBlock(type);
  const value = text.trim();
  if ("label" in block) block.label = value;
  if ("text" in block) block.text = value;
  let focus = "label" in block ? focusKey("label", block.id) : focusKey("text", block.id);
  const firstOption = isChoice(block) ? block.options[0] : undefined;
  if (firstOption && value) focus = focusKey("option", block.id, firstOption.id);
  if (block.type === "page_break") focus = "composer";
  return { block, focus };
}

export function insertAt(definition: FormDefinition, index: number, block: Block) {
  return insertBlock(definition, index, block);
}
