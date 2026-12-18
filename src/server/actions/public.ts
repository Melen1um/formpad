"use server";

import { validateSubmission } from "@/lib/forms/validate";
import { getPublicForm, incrementViews, insertSubmission } from "@/server/forms";

export type SubmitResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/**
 * Public submission. Trusts nothing from the browser: reloads the published version,
 * recomputes which questions are visible, validates and stores label snapshots.
 */
export async function submitResponseAction(
  slug: string,
  answers: unknown,
  honeypot: string,
): Promise<SubmitResult> {
  const form = await getPublicForm(String(slug));
  if (!form || !form.definition) return { ok: false, error: "This form is not available." };
  if (form.isClosed) return { ok: false, error: "This form is closed and no longer accepts responses." };

  // Bots fill every field. Pretend it worked and store nothing.
  if (typeof honeypot === "string" && honeypot.trim() !== "") return { ok: true };

  const result = validateSubmission(form.definition, answers);
  if (!result.ok) {
    return {
      ok: false,
      error: "Some answers need attention.",
      fieldErrors: result.errors,
    };
  }
  await insertSubmission(form.id, result.answers);
  return { ok: true };
}

export async function recordViewAction(slug: string): Promise<void> {
  await incrementViews(String(slug));
}
