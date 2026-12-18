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
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { faGripVertical, faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useId } from "react";
import { Icon } from "@/components/ui/icon";
import { addOption, moveOption, removeOption, updateOption } from "@/lib/forms/edits";
import { LIMITS, type ChoiceBlock, type ChoiceOption } from "@/lib/forms/schema";
import { cn } from "@/lib/cn";
import { focusKey, useRequestFocus } from "./focus";
import { useWorkspace } from "./workspace";

const verticalOnly = ({ transform }: { transform: { x: number; y: number; scaleX: number; scaleY: number } }) => ({
  ...transform,
  x: 0,
});

export function OptionsEditor({ block, nextFocus }: { block: ChoiceBlock; nextFocus: string }) {
  const { update } = useWorkspace();
  const requestFocus = useRequestFocus();
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function add(afterIndex?: number) {
    let created: string | null = null;
    update((definition) => {
      const result = addOption(definition, block.id, afterIndex);
      created = result.optionId;
      return result.definition;
    });
    if (created) requestFocus(focusKey("option", block.id, created));
  }

  function onDragEnd(event: DragEndEvent) {
    const from = block.options.findIndex((o) => o.id === event.active.id);
    const to = block.options.findIndex((o) => o.id === event.over?.id);
    if (from >= 0 && to >= 0) update((definition) => moveOption(definition, block.id, from, to));
  }

  return (
    <div className="mt-3">
      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} modifiers={[verticalOnly]}>
        <SortableContext items={block.options.map((o) => o.id)} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-1.5">
            {block.options.map((option, index) => (
              <OptionRow
                key={option.id}
                block={block}
                option={option}
                index={index}
                onEnter={() => {
                  const next = block.options[index + 1];
                  const isLast = next === undefined;
                  if (next && next.label.trim() === "") {
                    // Fill the empty options that are already there before adding more.
                    requestFocus(focusKey("option", block.id, next.id));
                  } else if (isLast && option.label.trim() === "" && block.options.length > 1) {
                    // Enter on an empty last option leaves the list, like in a document.
                    update((definition) => removeOption(definition, block.id, option.id));
                    requestFocus(nextFocus);
                  } else add(index);
                }}
                onRemove={() => {
                  const previous = block.options[index - 1] ?? block.options[index + 1];
                  update((definition) => removeOption(definition, block.id, option.id));
                  if (previous) requestFocus(focusKey("option", block.id, previous.id));
                }}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {block.options.length < LIMITS.options ? (
        <button
          type="button"
          onClick={() => add()}
          className="mt-2 inline-flex h-8 items-center gap-2 rounded-full px-3 text-[13px] font-medium text-muted hover:bg-hover hover:text-ink"
        >
          <Icon icon={faPlus} />
          Add option
        </button>
      ) : null}
    </div>
  );
}

function OptionRow({
  block,
  option,
  index,
  onEnter,
  onRemove,
}: {
  block: ChoiceBlock;
  option: ChoiceOption;
  index: number;
  onEnter: () => void;
  onRemove: () => void;
}) {
  const { update } = useWorkspace();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: option.id });
  const canRemove = block.options.length > 1;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "group/option relative flex items-center gap-2 rounded-[var(--radius-control)] border border-line bg-paper py-1 pr-1 pl-1 focus-within:border-accent",
        isDragging && "z-10 shadow-[var(--shadow-lift)]",
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="flex h-8 w-5 cursor-grab items-center justify-center rounded text-[12px] text-faint opacity-0 group-focus-within/option:opacity-100 group-hover/option:opacity-100 hover:text-ink focus-visible:opacity-100 active:cursor-grabbing"
        aria-label={`Reorder option ${index + 1}`}
        {...attributes}
        {...listeners}
      >
        <Icon icon={faGripVertical} />
      </button>
      <OptionMarker type={block.type} index={index} />
      <input
        data-focus={focusKey("option", block.id, option.id)}
        value={option.label}
        onChange={(event) => update((d) => updateOption(d, block.id, option.id, event.target.value))}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onEnter();
          } else if (event.key === "Backspace" && option.label === "" && canRemove) {
            event.preventDefault();
            onRemove();
          }
        }}
        placeholder={`Option ${index + 1}`}
        aria-label={`Option ${index + 1}`}
        maxLength={LIMITS.optionLabel}
        className="h-8 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
      />
      {canRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="flex size-8 items-center justify-center rounded-full text-[13px] text-faint opacity-0 group-focus-within/option:opacity-100 group-hover/option:opacity-100 hover:bg-hover hover:text-ink focus-visible:opacity-100"
          aria-label={`Remove option ${index + 1}`}
        >
          <Icon icon={faXmark} />
        </button>
      ) : null}
    </li>
  );
}

function OptionMarker({ type, index }: { type: ChoiceBlock["type"]; index: number }) {
  if (type === "dropdown") {
    return <span className="w-5 text-center text-[13px] text-faint tabular-nums">{index + 1}</span>;
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-[18px] shrink-0 border-[1.5px] border-line-strong",
        type === "single_choice" ? "rounded-full" : "rounded-[5px]",
      )}
    />
  );
}
