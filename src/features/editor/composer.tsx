"use client";

import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { BLOCK_META, BLOCK_ORDER } from "@/lib/forms/blocks";
import type { BlockType } from "@/lib/forms/schema";
import { BLOCK_ICON } from "./block-icons";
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
  const { definition, update } = useWorkspace();
  const requestFocus = useRequestFocus();
  const listId = useId();
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const isEmpty = definition.blocks.length === 0;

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

  /** Close the menu; a lone "/" goes with it, a half-typed command stays as text. */
  function closeMenu() {
    if (query.trim()) setDismissed(slash);
    else setText(prefix.trimEnd());
  }

  /** The button does what typing "/" does, for people who do not know about it. */
  function toggleMenu() {
    if (open) {
      closeMenu();
      return;
    }
    // A dismissed command is still in the line: open it again instead of adding another.
    if (slash < 0) setText(text.trim() ? `${text.trimEnd()} /` : "/");
    setActive(0);
    setDismissed(null);
    requestFocus("composer");
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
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
          className="h-11 min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-faint"
          autoComplete="off"
          onBlur={() => open && closeMenu()}
          maxLength={500}
        />
        {isEmpty ? null : (
          <button
            type="button"
            // Keep focus in the line, so the menu stays driven by the keyboard.
            onMouseDown={(event) => event.preventDefault()}
            onClick={toggleMenu}
            aria-expanded={open}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-line-strong bg-paper px-3 text-[13px] font-medium text-ink-soft hover:bg-hover hover:text-ink"
          >
            <Icon icon={faPlus} />
            All blocks
          </button>
        )}
      </div>
      {open ? (
        <div
          ref={panelRef}
          // Clicks and scrolling inside the menu must not take the focus from the line.
          onMouseDown={(event) => event.preventDefault()}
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
      {isEmpty ? <BlockButtons onPick={(type) => add(type, prefix)} /> : null}
    </div>
  );
}

/** Every block type in plain sight while the form is empty. */
function BlockButtons({ onPick }: { onPick: (type: BlockType) => void }) {
  return (
    <div role="group" aria-label="Add your first block" className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {BLOCK_ORDER.map((type) => (
        <button
          key={type}
          type="button"
          onClick={() => onPick(type)}
          className="flex h-11 items-center gap-2.5 rounded-[var(--radius-control)] border border-line bg-paper px-3 text-left text-sm font-medium text-ink-soft transition-colors hover:border-line-strong hover:bg-hover hover:text-ink"
        >
          <span className="flex w-4 justify-center text-[13px] text-accent">
            <Icon icon={BLOCK_ICON[type]} />
          </span>
          {BLOCK_META[type].name}
        </button>
      ))}
    </div>
  );
}
