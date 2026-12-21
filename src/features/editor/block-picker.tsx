"use client";

import { useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { BLOCK_META, BLOCK_ORDER, GROUP_LABEL, filterBlockTypes, type BlockGroup } from "@/lib/forms/blocks";

export { filterBlockTypes };
import type { BlockType } from "@/lib/forms/schema";
import { cn } from "@/lib/cn";
import { BLOCK_ICON } from "./block-icons";

/** Arrow keys, Enter and Escape for a list driven from an input that keeps focus. */
export function pickerKeyDown(
  event: KeyboardEvent,
  {
    count,
    active,
    setActive,
    onPick,
    onClose,
  }: {
    count: number;
    active: number;
    setActive: (index: number) => void;
    onPick: (index: number) => void;
    onClose: () => void;
  },
): boolean {
  switch (event.key) {
    case "ArrowDown":
      event.preventDefault();
      if (count) setActive((active + 1) % count);
      return true;
    case "ArrowUp":
      event.preventDefault();
      if (count) setActive((active - 1 + count) % count);
      return true;
    case "Enter":
      event.preventDefault();
      if (count) onPick(active);
      return true;
    case "Escape":
      event.preventDefault();
      onClose();
      return true;
    default:
      return false;
  }
}

export function BlockPicker({
  id,
  types,
  active,
  onActiveChange,
  onPick,
  className,
}: {
  id: string;
  types: BlockType[];
  active: number;
  onActiveChange: (index: number) => void;
  onPick: (type: BlockType) => void;
  className?: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  /**
   * Browsers also send mousemove when the list opens or scrolls under a resting pointer.
   * That must not change the highlighted block, or Enter would insert the wrong one.
   */
  function pointerMoved({ screenX: x, screenY: y }: MouseEvent): boolean {
    const last = pointer.current;
    pointer.current = { x, y };
    return last !== null && (last.x !== x || last.y !== y);
  }

  const showGroups = types.length === BLOCK_ORDER.length;
  const grouped = useMemo(() => {
    const groups: { group: BlockGroup | null; items: { type: BlockType; index: number }[] }[] = [];
    if (!showGroups) return [{ group: null, items: types.map((type, index) => ({ type, index })) }];
    types.forEach((type, index) => {
      const group = BLOCK_META[type].group;
      const last = groups[groups.length - 1];
      if (last && last.group === group) last.items.push({ type, index });
      else groups.push({ group, items: [{ type, index }] });
    });
    return groups;
  }, [types, showGroups]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (types.length === 0) {
    return <p className={cn("px-3 py-3 text-sm text-muted", className)}>No block matches that.</p>;
  }

  return (
    <ul ref={listRef} id={id} role="listbox" aria-label="Block types" className={cn("max-h-[min(20rem,45dvh)] overflow-y-auto p-1.5", className)}>
      {grouped.map(({ group, items }) => (
        <li key={group ?? "results"} role="presentation">
          {group ? (
            <p className="px-2.5 pt-2 pb-1 text-xs font-medium text-faint" aria-hidden="true">
              {GROUP_LABEL[group]}
            </p>
          ) : null}
          <ul role="presentation">
            {items.map(({ type, index }) => {
              const meta = BLOCK_META[type];
              const selected = index === active;
              return (
                <li
                  key={type}
                  id={`${id}-${type}`}
                  role="option"
                  aria-selected={selected}
                  data-index={index}
                  onMouseMove={(event) => pointerMoved(event) && !selected && onActiveChange(index)}
                  onMouseDown={(event) => {
                    // Keep focus in the input that drives the picker.
                    event.preventDefault();
                    onPick(type);
                  }}
                  className={cn(
                    "flex cursor-default items-center gap-3 rounded-[var(--radius-control)] px-2.5 py-2",
                    selected ? "bg-hover" : undefined,
                  )}
                >
                  <span className="flex size-8 items-center justify-center rounded-lg border border-line bg-paper text-[13px] text-ink-soft">
                    <Icon icon={BLOCK_ICON[type]} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">{meta.name}</span>
                    <span className="block truncate text-[13px] text-muted">{meta.hint}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}
