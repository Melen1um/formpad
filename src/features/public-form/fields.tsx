"use client";

import { faStar } from "@fortawesome/free-solid-svg-icons";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { controlClass } from "@/components/ui/field";
import type { RawValue } from "@/lib/forms/logic";
import { LIMITS, RATING_MAX, type QuestionBlock } from "@/lib/forms/schema";
import { cn } from "@/lib/cn";

type FieldProps = {
  block: QuestionBlock;
  value: RawValue;
  error?: string;
  onChange: (value: RawValue) => void;
};

/** One question as the respondent sees it: label, description, control, error. */
export function QuestionField({ block, value, error, onChange }: FieldProps) {
  const id = `q-${block.id}`;
  const describedBy = [block.help ? `${id}-help` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  const isGroup = block.type === "single_choice" || block.type === "multi_choice" || block.type === "rating";
  const label = block.label.trim() || "Untitled question";

  const heading = (
    <>
      {label}
      {block.required ? (
        <span className="ml-1 text-accent" aria-hidden="true">
          *
        </span>
      ) : null}
      {block.required ? <span className="sr-only"> (required)</span> : null}
    </>
  );

  const body = (
    <>
      {block.help ? (
        <p id={`${id}-help`} className="mt-1 text-sm whitespace-pre-line text-muted">
          {block.help}
        </p>
      ) : null}
      <div className="mt-3">
        <Control
          block={block}
          id={id}
          label={label}
          value={value}
          onChange={onChange}
          invalid={Boolean(error)}
          describedBy={describedBy}
        />
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </>
  );

  return isGroup ? (
    <fieldset data-field={block.id} aria-describedby={describedBy} aria-invalid={error ? true : undefined}>
      <legend className="text-[17px] leading-snug font-semibold text-ink">{heading}</legend>
      {body}
    </fieldset>
  ) : (
    <div data-field={block.id}>
      <label htmlFor={id} className="block text-[17px] leading-snug font-semibold text-ink">
        {heading}
      </label>
      {body}
    </div>
  );
}

function Control({
  block,
  id,
  label,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  block: QuestionBlock;
  id: string;
  label: string;
  value: RawValue;
  onChange: (value: RawValue) => void;
  invalid: boolean;
  describedBy?: string;
}) {
  const text = typeof value === "string" ? value : "";
  const common = {
    id,
    "aria-invalid": invalid || undefined,
    "aria-describedby": describedBy,
    "aria-required": block.required || undefined,
  };

  switch (block.type) {
    case "short_text":
    case "email":
    case "number":
      return (
        <input
          {...common}
          type={block.type === "email" ? "email" : "text"}
          inputMode={block.type === "number" ? "decimal" : block.type === "email" ? "email" : undefined}
          autoComplete={block.type === "email" ? "email" : "off"}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          placeholder={block.placeholder}
          maxLength={LIMITS.shortAnswer}
          className={cn(controlClass, "h-12 max-w-[520px]")}
        />
      );
    case "long_text":
      return (
        <textarea
          {...common}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          placeholder={block.placeholder}
          maxLength={LIMITS.longAnswer}
          rows={4}
          className={cn(controlClass, "min-h-32 py-3 leading-relaxed")}
        />
      );
    case "date":
      return (
        <input
          {...common}
          type="date"
          value={text}
          onChange={(event) => onChange(event.target.value)}
          className={cn(controlClass, "h-12 w-[220px]")}
        />
      );
    case "dropdown":
      return (
        <select
          {...common}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          className={cn(controlClass, "h-12 max-w-[520px] appearance-none bg-[length:12px] bg-[right_16px_center] bg-no-repeat pr-10", text ? "text-ink" : "text-faint")}
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%235f6670' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E\")",
          }}
        >
          <option value="">Select an option</option>
          {block.options.map((option, index) => (
            <option key={option.id} value={option.id}>
              {option.label.trim() || `Option ${index + 1}`}
            </option>
          ))}
        </select>
      );
    case "single_choice":
    case "multi_choice": {
      const multi = block.type === "multi_choice";
      const selected = multi ? (Array.isArray(value) ? value : []) : [text];
      return (
        <div className="flex max-w-[520px] flex-col gap-2">
          {block.options.map((option, index) => {
            const checked = selected.includes(option.id);
            return (
              <ChoiceOption
                key={option.id}
                name={id}
                multi={multi}
                checked={checked}
                label={option.label.trim() || `Option ${index + 1}`}
                onToggle={() => {
                  if (!multi) onChange(option.id);
                  else onChange(checked ? selected.filter((v) => v !== option.id) : [...selected, option.id]);
                }}
              />
            );
          })}
        </div>
      );
    }
    case "rating":
      return <Rating id={id} label={label} value={text} onChange={onChange} />;
  }
}

function ChoiceOption({
  name,
  multi,
  checked,
  label,
  onToggle,
}: {
  name: string;
  multi: boolean;
  checked: boolean;
  label: ReactNode;
  onToggle: () => void;
}) {
  return (
    <label
      className={cn(
        "flex min-h-12 cursor-pointer items-center gap-3 rounded-[var(--radius-control)] border px-4 py-2.5 text-[15px] transition-colors",
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent",
        checked ? "border-accent bg-accent-soft" : "border-line-strong bg-paper hover:border-faint",
      )}
    >
      <input type={multi ? "checkbox" : "radio"} name={name} checked={checked} onChange={onToggle} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-5 shrink-0 items-center justify-center border-[1.5px] transition-colors",
          multi ? "rounded-[6px]" : "rounded-full",
          checked ? "border-accent bg-accent" : "border-line-strong bg-paper",
        )}
      >
        {checked ? (
          multi ? (
            <svg viewBox="0 0 12 10" className="w-2.5" aria-hidden="true">
              <path d="M1 5l3.2 3L11 1" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <span className="size-2 rounded-full bg-white" />
          )
        ) : null}
      </span>
      <span className="text-ink">{label}</span>
    </label>
  );
}

function Rating({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: RawValue) => void;
}) {
  const current = Number(value) || 0;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function onKeyDown(event: KeyboardEvent, star: number) {
    const delta = event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = Math.min(RATING_MAX, Math.max(1, star + delta));
    onChange(String(next));
    refs.current[next - 1]?.focus();
  }
  return (
    <div role="radiogroup" aria-label={label} id={id} className="flex gap-1">
      {Array.from({ length: RATING_MAX }, (_, i) => {
        const star = i + 1;
        const on = star <= current;
        return (
          <button
            key={star}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={star === current}
            aria-label={`${star} of ${RATING_MAX}`}
            tabIndex={star === (current || 1) ? 0 : -1}
            onClick={() => onChange(star === current ? "" : String(star))}
            onKeyDown={(event) => onKeyDown(event, star)}
            className={cn(
              "flex size-11 items-center justify-center rounded-full text-[26px] transition-colors hover:bg-hover",
              on ? "text-accent" : "text-line-strong",
            )}
          >
            <Icon icon={faStar} />
          </button>
        );
      })}
    </div>
  );
}
