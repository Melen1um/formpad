"use client";

import { faCodeBranch, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useId } from "react";
import { Icon } from "@/components/ui/icon";
import { displayLabel } from "@/lib/forms/blocks";
import { setLogic } from "@/lib/forms/edits";
import { allowedOperators, canBeConditionSource, needsValue } from "@/lib/forms/logic";
import {
  RATING_MAX,
  isChoice,
  isQuestion,
  type Condition,
  type ConditionOperator,
  type QuestionBlock,
} from "@/lib/forms/schema";
import { cn } from "@/lib/cn";
import { useWorkspace } from "./workspace";

const control =
  "h-8 max-w-full rounded-full border border-line-strong bg-paper px-3 text-[13px] text-ink outline-none focus-visible:border-accent";

const OPERATOR_LABEL: Record<ConditionOperator, string> = {
  equals: "is",
  not_equals: "is not",
  contains: "contains",
  is_answered: "is answered",
  is_not_answered: "is not answered",
};
const MULTI_LABEL: Partial<Record<ConditionOperator, string>> = {
  equals: "includes",
  not_equals: "does not include",
  is_answered: "has an answer",
  is_not_answered: "has no answer",
};

function operatorsFor(source: QuestionBlock): { value: ConditionOperator; label: string }[] {
  return allowedOperators(source).map((value) => ({
    value,
    label: (source.type === "multi_choice" ? MULTI_LABEL[value] : undefined) ?? OPERATOR_LABEL[value],
  }));
}

function firstValue(source: QuestionBlock): string {
  if (isChoice(source)) return source.options[0]?.id ?? "";
  if (source.type === "rating") return String(RATING_MAX);
  return "";
}

/** "Show if <question> <operator> <value>" for a conditional question. */
export function LogicEditor({ block, condition }: { block: QuestionBlock; condition: Condition }) {
  const { definition, update } = useWorkspace();
  const id = useId();
  const index = definition.blocks.findIndex((b) => b.id === block.id);
  const sources = definition.blocks.filter(
    (candidate): candidate is QuestionBlock =>
      isQuestion(candidate) && canBeConditionSource(definition, index, candidate.id),
  );
  const source = sources.find((s) => s.id === condition.blockId);
  if (!source) return null;

  const set = (next: Condition | null) => update((d) => setLogic(d, block.id, next));
  const operators = operatorsFor(source);

  return (
    <div
      role="group"
      aria-label="Condition for showing this question"
      className="mt-3 flex flex-wrap items-center gap-2 sm:flex-nowrap rounded-[var(--radius-control)] bg-canvas px-3 py-2 text-[13px] text-ink-soft"
    >
      <Icon icon={faCodeBranch} className="text-accent" />
      <span className="shrink-0">Show if</span>
      <label htmlFor={`${id}-source`} className="sr-only">
        Question
      </label>
      <select
        id={`${id}-source`}
        value={source.id}
        onChange={(event) => {
          const next = sources.find((s) => s.id === event.target.value);
          if (!next) return;
          set(
            isChoice(next) || next.type === "rating"
              ? { blockId: next.id, operator: "equals", value: firstValue(next) }
              : { blockId: next.id, operator: "is_answered" },
          );
        }}
        className={cn(control, "min-w-0 basis-full sm:max-w-[260px] sm:flex-1 sm:basis-0")}
      >
        {sources.map((s) => (
          <option key={s.id} value={s.id}>
            {displayLabel(s.label)}
          </option>
        ))}
      </select>
      <label htmlFor={`${id}-operator`} className="sr-only">
        Comparison
      </label>
      <select
        id={`${id}-operator`}
        value={condition.operator}
        onChange={(event) => {
          const operator = event.target.value as ConditionOperator;
          set(
            needsValue(operator)
              ? { blockId: source.id, operator, value: condition.value || firstValue(source) }
              : { blockId: source.id, operator },
          );
        }}
        className={cn(control, "shrink-0")}
      >
        {operators.map((op) => (
          <option key={op.value} value={op.value}>
            {op.label}
          </option>
        ))}
      </select>
      {needsValue(condition.operator) ? (
        <ValueControl
          id={`${id}-value`}
          source={source}
          value={condition.value ?? ""}
          onChange={(value) => set({ ...condition, value })}
        />
      ) : null}
      <button
        type="button"
        onClick={() => set(null)}
        className="ml-auto flex size-7 shrink-0 items-center justify-center rounded-full text-faint hover:bg-hover hover:text-ink"
        aria-label="Remove condition"
        title="Remove condition"
      >
        <Icon icon={faXmark} />
      </button>
    </div>
  );
}

function ValueControl({
  id,
  source,
  value,
  onChange,
}: {
  id: string;
  source: QuestionBlock;
  value: string;
  onChange: (value: string) => void;
}) {
  const label = (
    <label htmlFor={id} className="sr-only">
      Value
    </label>
  );
  if (isChoice(source)) {
    return (
      <>
        {label}
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={cn(control, "min-w-0 sm:max-w-[160px]")}>
          {source.options.map((option, i) => (
            <option key={option.id} value={option.id}>
              {option.label.trim() || `Option ${i + 1}`}
            </option>
          ))}
        </select>
      </>
    );
  }
  if (source.type === "rating") {
    return (
      <>
        {label}
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={control}>
          {Array.from({ length: RATING_MAX }, (_, i) => String(i + 1)).map((star) => (
            <option key={star} value={star}>
              {star} {star === "1" ? "star" : "stars"}
            </option>
          ))}
        </select>
      </>
    );
  }
  const empty = value.trim() === "";
  return (
    <>
      {label}
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        inputMode={source.type === "number" ? "decimal" : undefined}
        type={source.type === "date" ? "date" : "text"}
        placeholder="Type a value"
        maxLength={200}
        aria-invalid={empty || undefined}
        title={empty ? "Type a value, or the question will never show" : undefined}
        className={cn(control, "w-36 rounded-full", empty && "border-warning")}
      />
    </>
  );
}
