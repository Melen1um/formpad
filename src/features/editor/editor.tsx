"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { faRotateLeft, faRotateRight } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { moveBlock, setTitle } from "@/lib/forms/edits";
import { BLOCK_META } from "@/lib/forms/blocks";
import { LIMITS, isQuestion, type Block } from "@/lib/forms/schema";
import { FormCover } from "@/components/form-cover";
import { resolveTheme, themeVariables } from "@/lib/forms/theme";
import { cn } from "@/lib/cn";
import { AutoTextarea } from "./auto-textarea";
import { BlockView } from "./block-view";
import { Composer } from "./composer";
import { DesignPanel } from "./design-panel";
import { FocusProvider, focusKey, useRequestFocus } from "./focus";
import { useWorkspace } from "./workspace";

const verticalOnly = ({ transform }: { transform: { x: number; y: number; scaleX: number; scaleY: number } }) => ({
  ...transform,
  x: 0,
});

function primaryFocus(block: Block): string | null {
  if (block.type === "page_break") return null;
  return isQuestion(block) ? focusKey("label", block.id) : focusKey("text", block.id);
}

export function Editor() {
  return (
    <FocusProvider>
      <EditorCanvas />
    </FocusProvider>
  );
}

function EditorCanvas() {
  const { definition, update, undo, redo, canUndo, canRedo } = useWorkspace();
  const requestFocus = useRequestFocus();

  // One history for the whole form, also while the caret is in a field. The add line keeps
  // its own while it holds text that is not part of the form yet.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && !(key === "y" && event.ctrlKey)) return;
      const target = event.target;
      if (target instanceof HTMLInputElement && target.dataset.focus === "composer" && target.value) return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const blocks = definition.blocks;
  const { cover } = resolveTheme(definition.theme);
  const dndId = useId();
  const [activeId, setActiveId] = useState<string | null>(null);

  // Where Enter and ArrowUp lead from each block, and the page number after each break.
  const layout = useMemo(() => {
    const focusables = blocks.map(primaryFocus);
    const pages = blocks.map(
      (_, index) => 1 + blocks.slice(0, index + 1).filter((b) => b.type === "page_break").length,
    );
    return blocks.map((_, index) => ({
      next: focusables.slice(index + 1).find(Boolean) ?? "composer",
      previous: focusables.slice(0, index).reverse().find(Boolean) ?? "title",
      page: pages[index] ?? 1,
    }));
  }, [blocks]);

  const nameOf = (id: string | number) => {
    const block = blocks.find((b) => b.id === id);
    if (!block) return "block";
    const text = "label" in block ? block.label : "text" in block ? block.text : "";
    return text.trim() || BLOCK_META[block.type].name;
  };
  const positionOf = (id: string | number | undefined) => blocks.findIndex((b) => b.id === id) + 1;
  const announcements = {
    onDragStart: ({ active }: { active: { id: string | number } }) =>
      `Picked up ${nameOf(active.id)}. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
    onDragOver: ({ active, over }: { active: { id: string | number }; over: { id: string | number } | null }) =>
      over ? `${nameOf(active.id)} is now at position ${positionOf(over.id)} of ${blocks.length}.` : undefined,
    onDragEnd: ({ active, over }: { active: { id: string | number }; over: { id: string | number } | null }) =>
      over ? `${nameOf(active.id)} dropped at position ${positionOf(over.id)}.` : `${nameOf(active.id)} dropped.`,
    onDragCancel: ({ active }: { active: { id: string | number } }) => `Moving ${nameOf(active.id)} was cancelled.`,
  };

  function onDragEnd(event: DragEndEvent) {
    const from = blocks.findIndex((b) => b.id === event.active.id);
    const to = blocks.findIndex((b) => b.id === event.over?.id);
    if (from >= 0 && to >= 0) update((d) => moveBlock(d, from, to));
  }

  return (
    <main className="px-3 pt-4 pb-32 sm:px-6 sm:pt-5">
      <div className="mx-auto mb-3 flex w-full max-w-[760px] items-center gap-1">
        <Button variant="ghost" size="icon" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={undo}>
          <Icon icon={faRotateLeft} />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Redo" title="Redo" disabled={!canRedo} onClick={redo}>
          <Icon icon={faRotateRight} />
        </Button>
        <span className="flex-1" />
        <DesignPanel />
      </div>
      {/* The sheet looks like the public form: same page colour, cover and accent. */}
      <article
        style={themeVariables(definition.theme)}
        className="mx-auto w-full max-w-[760px] rounded-[var(--radius-panel)] border border-line bg-[var(--form-page)]"
      >
        {cover ? (
          <FormCover cover={cover} className="h-[96px] rounded-t-[calc(var(--radius-panel)-1px)] sm:h-[140px]" />
        ) : null}
        <div className={cn("px-5 pb-12 sm:px-12 md:px-20", cover ? "pt-8 md:pt-10" : "pt-10 md:pt-14")}>
          <AutoTextarea
            data-focus="title"
            value={definition.title}
            onChange={(event) => update((d) => setTitle(d, event.target.value.replace(/\n/g, " ")))}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                requestFocus(
                  layout[0]?.previous === "title" && blocks[0] ? (primaryFocus(blocks[0]) ?? "composer") : "composer",
                );
              }
            }}
            placeholder="Form title"
            aria-label="Form title"
            maxLength={LIMITS.title}
            autoFocus={definition.title === "" && blocks.length === 0}
            className="font-display text-[34px] leading-[1.1] font-semibold tracking-[-0.02em] text-ink sm:text-[42px]"
          />

          <div className="mt-8 flex flex-col gap-1">
            <DndContext
              id={dndId}
              accessibility={{ announcements }}
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}
              modifiers={[verticalOnly]}
            >
              <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
                {blocks.map((block, index) => {
                  const place = layout[index] ?? { next: "composer", previous: "title", page: 1 };
                  return (
                    <BlockView
                      key={block.id}
                      block={block}
                      active={block.id === activeId}
                      onActivate={setActiveId}
                      index={index}
                      total={blocks.length}
                      nextFocus={place.next}
                      previousFocus={place.previous}
                      pageNumber={place.page}
                    />
                  );
                })}
              </SortableContext>
            </DndContext>
          </div>

          <div className="mt-5">
            {blocks.length < LIMITS.blocks ? (
              <Composer />
            ) : (
              <p className="text-sm text-muted">This form has the maximum of {LIMITS.blocks} blocks.</p>
            )}
          </div>
        </div>
      </article>
    </main>
  );
}
