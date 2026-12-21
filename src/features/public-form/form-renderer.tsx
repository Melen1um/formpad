"use client";

import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { computeVisibility, getPages, type RawAnswers, type RawValue } from "@/lib/forms/logic";
import { isQuestion, type FormDefinition, type FormSettings } from "@/lib/forms/schema";
import { validateAnswers } from "@/lib/forms/validate";
import { cn } from "@/lib/cn";
import { recordViewAction, submitResponseAction } from "@/server/actions/public";
import { QuestionField } from "./fields";

type Mode = "live" | "preview";

export function FormRenderer({
  slug,
  definition,
  settings,
  mode = "live",
  embedded = false,
}: {
  slug: string;
  definition: FormDefinition;
  settings: FormSettings;
  mode?: Mode;
  embedded?: boolean;
}) {
  const [answers, setAnswers] = useState<RawAnswers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<"filling" | "sending" | "done">("filling");
  const [formError, setFormError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const topRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Count one view per browser session.
  useEffect(() => {
    if (mode !== "live") return;
    const key = `formpad:viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage can be blocked (private mode, embeds); count the view anyway.
    }
    void recordViewAction(slug);
  }, [mode, slug]);

  const visible = useMemo(() => computeVisibility(definition, answers), [definition, answers]);
  // Steps with nothing visible are skipped.
  const pages = useMemo(
    () => getPages(definition).map((page) => page.filter((block) => visible.has(block.id))).filter((page) => page.length > 0),
    [definition, visible],
  );
  const current = Math.min(step, Math.max(0, pages.length - 1));
  const page = pages[current] ?? [];
  const isLast = current >= pages.length - 1;

  function setAnswer(id: string, value: RawValue) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => key !== id)));
  }

  function focusFirstError(ids: string[]) {
    requestAnimationFrame(() => {
      const first = ids
        .map((id) => document.querySelector<HTMLElement>(`[data-field="${CSS.escape(id)}"]`))
        .find(Boolean);
      first?.scrollIntoView({ block: "center", behavior: "smooth" });
      first?.querySelector<HTMLElement>("input, textarea, select, button")?.focus({ preventScroll: true });
    });
  }

  function goTo(next: number) {
    setStep(next);
    setErrors({});
    // Move focus to the top so keyboard and screen reader users start the new step there.
    requestAnimationFrame(() => {
      topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      titleRef.current?.focus({ preventScroll: true });
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const pageIds = new Set(page.filter(isQuestion).map((block) => block.id));
    const pageCheck = validateAnswers(definition, answers, pageIds);
    if (!pageCheck.ok) {
      setErrors(pageCheck.errors);
      focusFirstError(page.map((b) => b.id).filter((id) => id in pageCheck.errors));
      return;
    }
    if (!isLast) {
      goTo(current + 1);
      return;
    }

    const all = validateAnswers(definition, answers);
    if (!all.ok) {
      showServerErrors(all.errors);
      return;
    }
    if (mode === "preview") {
      setStatus("done");
      return;
    }
    // Send only answers to questions the respondent can see.
    const payload = Object.fromEntries(Object.entries(answers).filter(([id]) => visible.has(id) && answers[id] !== undefined));
    setStatus("sending");
    const result = await submitResponseAction(slug, payload, honeypot).catch(() => ({
      ok: false as const,
      error: "Could not send your answers. Check your connection and try again.",
      fieldErrors: undefined,
    }));
    if (result.ok) {
      setStatus("done");
      requestAnimationFrame(() => topRef.current?.scrollIntoView({ block: "start" }));
      return;
    }
    setStatus("filling");
    setFormError(result.error);
    if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) showServerErrors(result.fieldErrors);
  }

  function showServerErrors(fieldErrors: Record<string, string>) {
    setErrors(fieldErrors);
    const target = pages.findIndex((p) => p.some((block) => block.id in fieldErrors));
    if (target >= 0 && target !== current) setStep(target);
    focusFirstError(Object.keys(fieldErrors));
  }

  if (status === "done") {
    return (
      <div ref={topRef} className="py-6" role="status">
        <Icon icon={faCircleCheck} className="text-[36px] text-accent" />
        <h1 className="mt-5 text-[30px] font-semibold sm:text-[36px]">{settings.thankYouTitle || "Thanks"}</h1>
        {settings.thankYouMessage ? (
          <p className="mt-3 max-w-[600px] text-[16px] whitespace-pre-line text-ink-soft">{settings.thankYouMessage}</p>
        ) : null}
        {mode === "preview" ? (
          <p className="mt-6 rounded-[var(--radius-control)] bg-canvas px-4 py-3 text-sm text-muted">
            This was a preview. Nothing was saved.
          </p>
        ) : null}
        <Button
          variant="secondary"
          className="mt-8"
          onClick={() => {
            setAnswers({});
            setErrors({});
            setStep(0);
            setStatus("filling");
          }}
        >
          Submit another response
        </Button>
      </div>
    );
  }

  const hasQuestions = definition.blocks.some(isQuestion);

  return (
    <div ref={topRef} className="scroll-mt-6">
      <h1
        ref={titleRef}
        tabIndex={-1}
        className={cn("font-semibold outline-none", embedded ? "text-[26px]" : "text-[30px] sm:text-[38px]")}
      >
        {definition.title.trim() || "Untitled form"}
      </h1>

      {pages.length > 1 ? (
        <div className="mt-6">
          <p className="text-[13px] text-muted" aria-live="polite">
            Step {current + 1} of {pages.length}
          </p>
          <div
            role="progressbar"
            aria-label="Progress"
            aria-valuemin={1}
            aria-valuemax={pages.length}
            aria-valuenow={current + 1}
            aria-valuetext={`Step ${current + 1} of ${pages.length}`}
            className="mt-2 h-1 overflow-hidden rounded-full bg-line"
          >
            <div
              className="h-full origin-left rounded-full bg-accent transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${(current + 1) / pages.length})` }}
            />
          </div>
        </div>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="mt-8">
        <div className="flex flex-col gap-9">
          {page.map((block) => {
            if (isQuestion(block)) {
              return (
                <QuestionField
                  key={block.id}
                  block={block}
                  value={answers[block.id]}
                  error={errors[block.id]}
                  onChange={(value) => setAnswer(block.id, value)}
                />
              );
            }
            if (block.type === "heading") {
              return block.text.trim() ? (
                <h2 key={block.id} className="-mb-4 text-[22px] font-semibold">
                  {block.text}
                </h2>
              ) : null;
            }
            if (block.type === "paragraph") {
              return block.text.trim() ? (
                <p key={block.id} className="-mb-2 max-w-[660px] text-[16px] leading-relaxed whitespace-pre-line text-ink-soft">
                  {block.text}
                </p>
              ) : null;
            }
            return null;
          })}
        </div>

        {/* Hidden from people and screen readers; bots tend to fill it. */}
        <div aria-hidden="true" className="absolute left-[-9999px] h-px w-px overflow-hidden">
          <label>
            Leave this field empty
            <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} name="website" />
          </label>
        </div>

        {formError ? (
          <p className="mt-8 rounded-[var(--radius-control)] bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
            {formError}
          </p>
        ) : null}

        {hasQuestions ? (
          <div className="mt-10 flex items-center gap-3">
            {current > 0 ? (
              <Button variant="ghost" size="lg" onClick={() => goTo(current - 1)}>
                Back
              </Button>
            ) : null}
            <Button type="submit" variant="primary" size="lg" disabled={status === "sending"} className="min-w-32">
              {status === "sending" ? "Sending..." : isLast ? "Submit" : "Next"}
            </Button>
          </div>
        ) : null}
      </form>
    </div>
  );
}
