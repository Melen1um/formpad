"use client";

import {
  faArrowDown,
  faArrowUp,
  faClone,
  faEllipsis,
  faRightLeft,
  faAlignJustify,
  faCodeBranch,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/ui/menu";
import { BLOCK_META } from "@/lib/forms/blocks";
import {
  changeBlockType,
  defaultCondition,
  dependentsOf,
  duplicateBlock,
  moveBlock,
  removeBlock,
  setHelp,
  setLogic,
} from "@/lib/forms/edits";
import { CHOICE_TYPES, QUESTION_TYPES, isChoice, isQuestion, type Block, type BlockType } from "@/lib/forms/schema";
import { toast } from "sonner";

const CHOICE_SET = new Set<BlockType>(CHOICE_TYPES);
import { BLOCK_ICON } from "./block-icons";
import { focusKey, useRequestFocus } from "./focus";
import { useWorkspace } from "./workspace";

function convertibleTypes(block: Block): BlockType[] {
  if (isQuestion(block)) return QUESTION_TYPES.filter((type) => type !== block.type);
  if (block.type === "heading") return ["paragraph"];
  if (block.type === "paragraph") return ["heading"];
  return [];
}

export function BlockMenu({ block, index, total }: { block: Block; index: number; total: number }) {
  const { definition, update } = useWorkspace();
  const requestFocus = useRequestFocus();
  const targets = convertibleTypes(block);
  const firstCondition = isQuestion(block) && !block.logic ? defaultCondition(definition, block.id) : null;
  const name = BLOCK_META[block.type].name;

  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`${name} block actions`}>
          <Icon icon={faEllipsis} />
        </Button>
      </MenuTrigger>
      <MenuContent align="end">
        {targets.length > 0 ? (
          <MenuSub>
            <MenuSubTrigger icon={<Icon icon={faRightLeft} />}>Turn into</MenuSubTrigger>
            <MenuSubContent>
              {targets.map((type) => (
                <MenuItem
                  key={type}
                  icon={<Icon icon={BLOCK_ICON[type]} />}
                  onSelect={() => {
                    const lost =
                      isChoice(block) !== CHOICE_SET.has(type) ? dependentsOf(definition, block.id).length : 0;
                    update((d) => changeBlockType(d, block.id, type));
                    if (lost > 0) {
                      toast(
                        lost === 1
                          ? "One condition used this question's options and was removed."
                          : `${lost} conditions used this question's options and were removed.`,
                      );
                    }
                  }}
                >
                  {BLOCK_META[type].name}
                </MenuItem>
              ))}
            </MenuSubContent>
          </MenuSub>
        ) : null}
        {isQuestion(block) ? (
          <MenuItem
            icon={<Icon icon={faAlignJustify} />}
            onSelect={() => {
              if (block.help === undefined) {
                update((d) => setHelp(d, block.id, ""));
                requestFocus(focusKey("text", block.id, "help"));
              } else {
                update((d) => setHelp(d, block.id, undefined));
              }
            }}
          >
            {block.help === undefined ? "Add description" : "Remove description"}
          </MenuItem>
        ) : null}
        {isQuestion(block) && block.logic ? (
          <MenuItem icon={<Icon icon={faCodeBranch} />} onSelect={() => update((d) => setLogic(d, block.id, null))}>
            Always show
          </MenuItem>
        ) : isQuestion(block) ? (
          <MenuItem
            icon={<Icon icon={faCodeBranch} />}
            disabled={!firstCondition}
            onSelect={() => firstCondition && update((d) => setLogic(d, block.id, firstCondition))}
          >
            {firstCondition ? "Show only if..." : "Show only if (add a question above first)"}
          </MenuItem>
        ) : null}
        {targets.length > 0 || isQuestion(block) ? <MenuSeparator /> : null}
        <MenuItem
          icon={<Icon icon={faArrowUp} />}
          disabled={index === 0}
          onSelect={() => update((d) => moveBlock(d, index, index - 1))}
        >
          Move up
        </MenuItem>
        <MenuItem
          icon={<Icon icon={faArrowDown} />}
          disabled={index === total - 1}
          onSelect={() => update((d) => moveBlock(d, index, index + 1))}
        >
          Move down
        </MenuItem>
        <MenuItem
          icon={<Icon icon={faClone} />}
          onSelect={() => {
            let copyId: string | null = null;
            update((d) => {
              const result = duplicateBlock(d, block.id);
              copyId = result.id;
              return result.definition;
            });
            if (copyId && block.type !== "page_break") {
              requestFocus(focusKey(isQuestion(block) ? "label" : "text", copyId));
            }
          }}
        >
          Duplicate
        </MenuItem>
        <MenuSeparator />
        <MenuItem danger icon={<Icon icon={faTrashCan} />} onSelect={() => update((d) => removeBlock(d, block.id))}>
          Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
