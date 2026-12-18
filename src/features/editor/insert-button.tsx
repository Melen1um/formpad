"use client";

import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { Popover } from "radix-ui";
import { useId, useMemo, useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { BlockType } from "@/lib/forms/schema";
import { BlockPicker, filterBlockTypes, pickerKeyDown } from "./block-picker";
import { useRequestFocus } from "./focus";
import { buildBlock, insertAt } from "./insert-block";
import { useWorkspace } from "./workspace";

/** "+" in the block gutter: insert a block at `index`. */
export function InsertButton({ index, className }: { index: number; className?: string }) {
  const { update } = useWorkspace();
  const requestFocus = useRequestFocus();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const types = useMemo(() => filterBlockTypes(query), [query]);

  function pick(type: BlockType) {
    const { block, focus } = buildBlock(type, "");
    update((definition) => insertAt(definition, index, block));
    setOpen(false);
    setQuery("");
    requestFocus(focus === "composer" ? "composer" : focus);
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
        setActive(0);
      }}
    >
      <Popover.Trigger
        className={className}
        aria-label="Insert a block below"
        title="Insert a block below"
      >
        <Icon icon={faPlus} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-50 w-[320px] rounded-[14px] border border-line bg-paper shadow-[var(--shadow-pop)] data-[state=open]:animate-[pop-in_160ms_var(--ease-out-expo)]"
        >
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) =>
              pickerKeyDown(event, {
                count: types.length,
                active,
                setActive,
                onPick: (i) => {
                  const type = types[i];
                  if (type) pick(type);
                },
                onClose: () => setOpen(false),
              })
            }
            placeholder="Search blocks"
            aria-label="Search blocks"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={types[active] ? `${listId}-${types[active]}` : undefined}
            className="h-11 w-full border-b border-line bg-transparent px-3.5 text-sm outline-none"
          />
          <BlockPicker id={listId} types={types} active={active} onActiveChange={setActive} onPick={pick} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
