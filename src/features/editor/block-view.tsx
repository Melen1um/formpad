"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { faCalendarDays, faGripVertical, faStar } from "@fortawesome/free-solid-svg-icons";
import { Switch } from "radix-ui";
import { memo, useId, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { BLOCK_META } from "@/lib/forms/blocks";
import { mapBlock, removeBlock, setHelp } from "@/lib/forms/edits";
import {
  LIMITS,
  RATING_MAX,
  isChoice,
  isQuestion,
  isTextLike,
  type Block,
  type QuestionBlock,
  type TextLikeBlock,
} from "@/lib/forms/schema";
import { cn } from "@/lib/cn";
import { AutoTextarea } from "./auto-textarea";
import { BlockMenu } from "./block-menu";
import { focusKey, useRequestFocus } from "./focus";
import { InsertButton } from "./insert-button";
import { LogicEditor } from "./logic-editor";
import { OptionsEditor } from "./options-editor";
import { useWorkspace } from "./workspace";

type Props = {
  block: Block;
  /** The block the user last worked in; its toolbar stays visible while its menu is open. */
  active: boolean;
  onActivate: (id: string) => void;
  index: number;
  total: number;
  nextFocus: string;
  previousFocus: string | null;
  pageNumber: number;
};

const gutterButton =
  "flex size-7 items-center justify-center rounded-md text-[12px] text-faint hover:bg-hover hover:text-ink";

export const BlockView = memo(function BlockView({
  block,
  active,
  onActivate,
  index,
  total,
  nextFocus,
  previousFocus,
  pageNumber,
}: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-block={block.id}
      onFocusCapture={() => onActivate(block.id)}
      onPointerDown={() => onActivate(block.id)}
      className={cn(
        "group/block relative -mx-3 rounded-[14px] px-3 py-3 transition-colors",
        "focus-within:bg-canvas/60 hover:bg-canvas/40",
        isDragging && "z-20 bg-paper shadow-[var(--shadow-lift)]",
      )}
    >
      {/* Desktop gutter: insert below and drag handle. */}
      <div className="absolute top-3 -left-[60px] hidden items-center gap-0.5 opacity-0 transition-opacity group-focus-within/block:opacity-100 group-hover/block:opacity-100 md:flex">
        <InsertButton index={index + 1} className={gutterButton} />
        <button
          ref={setActivatorNodeRef}
          type="button"
          className={cn(gutterButton, "cursor-grab active:cursor-grabbing")}
          aria-label={`Drag to reorder: ${BLOCK_META[block.type].name}`}
          {...attributes}
          {...listeners}
        >
          <Icon icon={faGripVertical} />
        </button>
      </div>

      {block.type === "page_break" ? (
        <PageBreak pageNumber={pageNumber} />
      ) : isQuestion(block) ? (
        <QuestionEditor block={block} nextFocus={nextFocus} previousFocus={previousFocus} />
      ) : (
        <ContentEditor block={block} nextFocus={nextFocus} previousFocus={previousFocus} />
      )}

      <Toolbar block={block} index={index} total={total} active={active} />
    </div>
  );
});

function Toolbar({
  block,
  index,
  total,
  active,
}: {
  block: Block;
  index: number;
  total: number;
  active: boolean;
}) {
  const { update } = useWorkspace();
  const switchId = useId();
  return (
    <div
      className={cn(
        "flex items-center justify-end gap-2",
        // Phones: floats over the gap below the active block, so the text under it stays put.
        // Desktop: appears in the corner with hover, focus or activity.
        "absolute right-2 z-10 max-md:-bottom-[18px] max-md:rounded-full max-md:border max-md:border-line-strong max-md:bg-paper max-md:px-1 md:top-2.5",
        active
          ? "md:opacity-100"
          : "max-md:hidden md:opacity-0 md:group-focus-within/block:opacity-100 md:group-hover/block:opacity-100",
      )}
    >
      {isQuestion(block) ? (
        <label
          htmlFor={switchId}
          className="flex items-center gap-2 rounded-full bg-paper py-1 pr-1 pl-2.5 text-[13px] text-muted"
        >
          Required
          <Switch.Root
            id={switchId}
            checked={block.required}
            onCheckedChange={(required) =>
              update((d) => mapBlock(d, block.id, (b) => (isQuestion(b) ? { ...b, required } : b)))
            }
            className="relative h-5 w-9 rounded-full bg-line-strong transition-colors data-[state=checked]:bg-accent"
          >
            <Switch.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white transition-transform duration-150 data-[state=checked]:translate-x-[18px]" />
          </Switch.Root>
        </label>
      ) : null}
      <span className="rounded-full bg-paper">
        <BlockMenu block={block} index={index} total={total} />
      </span>
    </div>
  );
}

function useNavigation(nextFocus: string, previousFocus: string | null) {
  const requestFocus = useRequestFocus();
  return {
    next: () => requestFocus(nextFocus),
    previous: () => previousFocus && requestFocus(previousFocus),
  };
}

function QuestionEditor({
  block,
  nextFocus,
  previousFocus,
}: {
  block: QuestionBlock;
  nextFocus: string;
  previousFocus: string | null;
}) {
  const { update } = useWorkspace();
  const nav = useNavigation(nextFocus, previousFocus);
  const requestFocus = useRequestFocus();
  const setField = (patch: Partial<Pick<QuestionBlock, "label" | "help">>) =>
    update((d) =>
      mapBlock(d, block.id, (b) => (isQuestion(b) ? ({ ...b, ...patch } as Block) : b)),
    );

  function onLabelKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      const firstOption = isChoice(block) ? block.options[0] : undefined;
      if (firstOption) requestFocus(focusKey("option", block.id, firstOption.id));
      else nav.next();
    } else if (event.key === "ArrowUp" && event.currentTarget.selectionStart === 0) {
      if (previousFocus) {
        event.preventDefault();
        nav.previous();
      }
    }
  }

  return (
    <>
      <div className="md:pr-40">
        <div className="relative">
          {/* Invisible copy of the label puts the required mark right after the last word. */}
          {block.required ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 text-[17px] leading-snug font-semibold break-words whitespace-pre-wrap text-transparent"
            >
              {block.label || `${BLOCK_META[block.type].name} question`}
              <span className="text-accent"> *</span>
            </div>
          ) : null}
          <AutoTextarea
            data-focus={focusKey("label", block.id)}
            value={block.label}
            onChange={(event) => setField({ label: event.target.value.replace(/\n/g, " ") })}
            onKeyDown={onLabelKey}
            placeholder={`${BLOCK_META[block.type].name} question`}
            aria-label={block.required ? "Question (required)" : "Question"}
            maxLength={LIMITS.label}
            className="relative pr-4 text-[17px] leading-snug font-semibold text-ink"
          />
        </div>
        {block.help !== undefined ? (
          <AutoTextarea
            data-focus={focusKey("text", block.id, "help")}
            value={block.help}
            onChange={(event) => setField({ help: event.target.value })}
            onBlur={() => {
              if (block.help?.trim() === "") update((d) => setHelp(d, block.id, undefined));
            }}
            placeholder="Description, shown under the question"
            aria-label="Description"
            maxLength={LIMITS.help}
            className="mt-1 text-sm text-muted"
          />
        ) : null}
        <FieldPreview block={block} nextFocus={nextFocus} />
      </div>
      {block.logic ? <LogicEditor block={block} condition={block.logic} /> : null}
    </>
  );
}

const DEFAULT_PLACEHOLDER: Record<TextLikeBlock["type"], string> = {
  short_text: "Placeholder for the answer",
  long_text: "Placeholder for a longer answer",
  email: "name@example.com",
  number: "0",
};

function FieldPreview({ block, nextFocus }: { block: QuestionBlock; nextFocus: string }) {
  const { update } = useWorkspace();
  if (isChoice(block)) return <OptionsEditor block={block} nextFocus={nextFocus} />;

  if (isTextLike(block)) {
    return (
      <div
        className={cn(
          "mt-3 flex max-w-[460px] rounded-[var(--radius-control)] border border-line bg-paper px-3.5 focus-within:border-accent",
          block.type === "long_text" ? "h-24 items-start pt-2.5" : "h-11 items-center",
        )}
      >
        <input
          value={block.placeholder ?? ""}
          onChange={(event) =>
            update((d) =>
              mapBlock(d, block.id, (b) =>
                isTextLike(b)
                  ? { ...b, placeholder: event.target.value.slice(0, LIMITS.placeholder) }
                  : b,
              ),
            )
          }
          placeholder={DEFAULT_PLACEHOLDER[block.type]}
          aria-label="Placeholder text shown to respondents"
          className="w-full bg-transparent text-[15px] text-muted outline-none placeholder:text-faint"
        />
      </div>
    );
  }

  if (block.type === "date") {
    return (
      <div
        className="mt-3 flex h-11 w-[200px] items-center justify-between rounded-[var(--radius-control)] border border-line bg-paper px-3.5 text-[15px] text-line-strong"
        aria-hidden="true"
      >
        DD / MM / YYYY
        <Icon icon={faCalendarDays} />
      </div>
    );
  }

  return (
    <div className="mt-3 flex gap-1.5 text-[22px] text-line-strong" aria-hidden="true">
      {Array.from({ length: RATING_MAX }, (_, i) => (
        <Icon key={i} icon={faStar} />
      ))}
    </div>
  );
}

function ContentEditor({
  block,
  nextFocus,
  previousFocus,
}: {
  block: Extract<Block, { type: "heading" | "paragraph" }>;
  nextFocus: string;
  previousFocus: string | null;
}) {
  const { update } = useWorkspace();
  const nav = useNavigation(nextFocus, previousFocus);
  const isHeading = block.type === "heading";
  return (
    <div className="md:pr-14">
      <AutoTextarea
        data-focus={focusKey("text", block.id)}
        value={block.text}
        onChange={(event) =>
          update((d) =>
            mapBlock(d, block.id, (b) =>
              b.type === "heading" || b.type === "paragraph"
                ? {
                    ...b,
                    text: isHeading ? event.target.value.replace(/\n/g, " ") : event.target.value,
                  }
                : b,
            ),
          )
        }
        onKeyDown={(event) => {
          if (event.key === "Enter" && isHeading) {
            event.preventDefault();
            nav.next();
          } else if (event.key === "Backspace" && block.text === "") {
            event.preventDefault();
            update((d) => removeBlock(d, block.id));
            nav.previous();
          }
        }}
        placeholder={
          isHeading ? "Section heading" : "Text for respondents: instructions, context, a thank-you"
        }
        aria-label={isHeading ? "Heading" : "Text"}
        maxLength={LIMITS.text}
        className={
          isHeading
            ? "font-display text-[22px] leading-tight font-semibold tracking-[-0.01em] text-ink"
            : "text-[15px] leading-relaxed text-ink-soft"
        }
      />
    </div>
  );
}

function PageBreak({ pageNumber }: { pageNumber: number }) {
  return (
    <div
      className="flex items-center gap-3 py-2 md:pr-14"
      role="separator"
      aria-label={`Page ${pageNumber} starts here`}
    >
      <span className="h-px flex-1 bg-line-strong" />
      <span className="rounded-full border border-line-strong bg-paper px-3 py-1 text-xs font-medium text-muted">
        Page {pageNumber}
      </span>
      <span className="h-px flex-1 bg-line-strong" />
    </div>
  );
}
