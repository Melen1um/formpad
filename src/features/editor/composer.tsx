"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { BlockType } from "@/lib/forms/schema";
import { BlockPicker, filterBlockTypes, pickerKeyDown } from "./block-picker";
import { useRequestFocus } from "./focus";
import { buildBlock, insertAt } from "./insert-block";
import { findCommand } from "./command";
import { useWorkspace } from "./workspace";

/**
 * The empty line at the end of the form. Type a question and press Enter to add it as a
 * short answer, or type / to choose any block type; text before the slash becomes the label.
 */
export function Composer() {
  const { update } = useWorkspace();
  const requestFocus = useRequestFocus();
  const listId = useId();
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const slash = findCommand(text);
  const open = slash >= 0 && slash !== dismissed;
  const prefix = open ? text.slice(0, slash) : text;
  const query = open ? text.slice(slash + 1) : "";
  const types = useMemo(() => (open ? filterBlockTypes(query) : []), [open, query]);

  // This line sits at the end of the form, often at the bottom edge of the screen.
  // Scroll just enough to show the whole menu, not only its first row.
  useEffect(() => {
    if (open) panelRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  function add(type: BlockType, label: string) {
    const { block, focus } = buildBlock(type, label);
    update((definition) => insertAt(definition, definition.blocks.length, block));
    setText("");
    setActive(0);
    setDismissed(null);
    // With a label typed, stay here for the next question, unless options come next.
    requestFocus(label.trim() && !focus.startsWith("option") ? "composer" : focus);
  }

  return (
    <div className="relative">
      <input
        data-focus="composer"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setActive(0);
        }}
        onKeyDown={(event) => {
          if (open && types.length > 0) {
            pickerKeyDown(event, {
              count: types.length,
              active,
              setActive,
              onPick: (index) => {
                const type = types[index];
                if (type) add(type, prefix);
              },
              onClose: () => setDismissed(slash),
            });
            return;
          }
          if (event.key === "Escape" && open) {
            event.preventDefault();
            setDismissed(slash);
            return;
          }
          if (event.key === "Enter" && text.trim()) {
            event.preventDefault();
            add("short_text", text);
          }
        }}
        placeholder="Type a question or press / for a block"
        aria-label="Add a block"
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && types[active] ? `${listId}-${types[active]}` : undefined}
        aria-autocomplete="list"
        className="h-11 w-full bg-transparent text-[17px] text-ink outline-none placeholder:text-faint"
        autoComplete="off"
        maxLength={500}
      />
      {open ? (
        <div
          ref={panelRef}
          className="absolute top-full left-0 z-20 mt-1 w-[min(340px,100%)] scroll-mb-4 rounded-[14px] border border-line bg-paper shadow-[var(--shadow-pop)]"
        >
          {prefix.trim() ? (
            <p className="border-b border-line px-3.5 py-2 text-[13px] text-muted">
              Adds <span className="font-medium text-ink">&ldquo;{prefix.trim()}&rdquo;</span> as
            </p>
          ) : null}
          <BlockPicker
            id={listId}
            types={types}
            active={active}
            onActiveChange={setActive}
            onPick={(type) => add(type, prefix)}
          />
        </div>
      ) : (
        <p className="mt-1 text-[13px] text-faint">
          Enter adds a short answer question. <span className="hidden sm:inline">Type / for every block type.</span>
        </p>
      )}
    </div>
  );
}
