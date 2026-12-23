"use client";

import { faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Textarea } from "@/components/ui/field";
import { draftFormAction } from "@/server/actions/ai";
import { useCreating } from "./create-button";

const EXAMPLES = [
  "Sign-up for a two-day marketing workshop, with sessions to pick and dietary needs",
  "Feedback after an online course, five questions at most",
  "Request a quote for a website: goals, budget, deadline",
];

/** Describe the form in a sentence and get an editable first draft. */
export function AiDraft({ maxLength }: { maxLength: number }) {
  const router = useRouter();
  const { creating, start } = useCreating();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const busy = creating === "ai";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim()) {
      setError("Describe the form first, one sentence is enough.");
      return;
    }
    setError(null);
    start("ai");
    const result = await draftFormAction(text).catch(() => ({
      ok: false as const,
      error: "Could not reach the server. Check your connection and try again.",
    }));
    if (result.ok) {
      // Stay busy until the editor opens.
      router.push(`/forms/${result.id}/edit`);
      return;
    }
    start(null);
    setError(result.error);
  }

  return (
    <section className="mt-4 rounded-[var(--radius-panel)] border border-line bg-paper px-5 py-6 sm:px-8 sm:py-7">
      <h2 className="text-[20px] font-semibold">Describe it and get a draft</h2>
      <p className="mt-1.5 max-w-[560px] text-[15px] text-muted">
        Say who fills it in and what you want to know. AI writes the questions, options and steps, you edit the rest.
      </p>
      <form onSubmit={onSubmit} className="mt-4">
        <label htmlFor={id} className="sr-only">
          Describe the form
        </label>
        <Textarea
          id={id}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
          }}
          maxLength={maxLength}
          disabled={busy}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder="Who fills it in, and what do you want to know?"
          className="min-h-20"
        />
        {error ? (
          <p id={`${id}-error`} role="alert" className="mt-2 text-[13px] font-medium text-danger">
            {error}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="submit"
            variant="accent"
            disabled={creating !== null}
            aria-busy={busy || undefined}
            className="min-w-[156px]"
          >
            <Icon icon={faWandMagicSparkles} />
            {busy ? "Writing..." : "Write a draft"}
          </Button>
          <span role="status" className="text-[13px] text-muted">
            {busy ? "This takes a few seconds." : ""}
          </span>
        </div>
        <ul className="mt-4 flex flex-col items-start gap-1.5" aria-label="Examples">
          {EXAMPLES.map((example) => (
            <li key={example}>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setText(example);
                  setError(null);
                }}
                className="text-left text-[13px] text-muted underline decoration-line-strong hover:text-ink hover:decoration-current disabled:opacity-50"
              >
                {example}
              </button>
            </li>
          ))}
        </ul>
      </form>
    </section>
  );
}
