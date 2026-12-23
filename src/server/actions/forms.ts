"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { conditionProblems, sanitizeLogic } from "@/lib/forms/logic";
import {
  LIMITS,
  formDefinitionSchema,
  formSettingsSchema,
  isChoice,
  isQuestion,
  type FormDefinition,
} from "@/lib/forms/schema";
import { findTemplate } from "@/lib/forms/templates";
import * as data from "@/server/forms";
import { getCurrentUser, requireUser } from "@/server/session";

export type ErrorCode = "not_found" | "invalid" | "unauthorized";
export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; code?: ErrorCode };

const formId = z.string().uuid();
const NOT_FOUND = { ok: false as const, error: "This form no longer exists.", code: "not_found" as const };
const SIGNED_OUT = {
  ok: false as const,
  error: "You were signed out. Sign in again in another tab, then come back: your edits are still here.",
  code: "unauthorized" as const,
};

function parseDefinition(input: unknown): FormDefinition | null {
  const parsed = formDefinitionSchema.safeParse(input);
  return parsed.success ? sanitizeLogic(parsed.data).definition : null;
}

/** The "template" field is optional; anything unknown gives a blank form. */
export async function createFormAction(input: FormData) {
  const user = await requireUser();
  const id = await data.createForm(user.id, findTemplate(input.get("template")));
  revalidatePath("/forms");
  redirect(`/forms/${id}/edit`);
}

export async function duplicateFormAction(id: string): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser();
  if (!formId.safeParse(id).success) return NOT_FOUND;
  const copyId = await data.duplicateForm(user.id, id);
  if (!copyId) return NOT_FOUND;
  revalidatePath("/forms");
  return { ok: true, id: copyId };
}

export async function deleteFormAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!formId.safeParse(id).success || !(await data.deleteForm(user.id, id))) return NOT_FOUND;
  revalidatePath("/forms");
  return { ok: true };
}

export async function renameFormAction(id: string, title: string): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = z.string().trim().max(LIMITS.title).safeParse(title);
  if (!parsed.success) return { ok: false, error: `Keep the title under ${LIMITS.title} characters.` };
  if (!formId.safeParse(id).success || !(await data.renameForm(user.id, id, parsed.data))) {
    return NOT_FOUND;
  }
  revalidatePath("/forms");
  revalidatePath(`/forms/${id}`, "layout");
  return { ok: true };
}

// The editor's own actions report a lost session instead of redirecting,
// so the browser keeps unsaved edits.

export async function saveDraftAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ savedAt: string }>> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  if (!formId.safeParse(id).success) return NOT_FOUND;
  const definition = parseDefinition(input);
  if (!definition) {
    return { ok: false, error: "Some changes could not be saved. Reload the page.", code: "invalid" };
  }
  const savedAt = await data.saveDraft(user.id, id, definition);
  if (!savedAt) return NOT_FOUND;
  return { ok: true, savedAt: savedAt.toISOString() };
}

/** Fill empty option labels so respondents never see a blank choice. */
function prepareForPublishing(definition: FormDefinition): FormDefinition {
  return {
    ...definition,
    blocks: definition.blocks.map((block) =>
      isChoice(block)
        ? {
            ...block,
            options: block.options.map((option, index) =>
              option.label.trim() ? option : { ...option, label: `Option ${index + 1}` },
            ),
          }
        : block,
    ),
  };
}

/** Publishes the stored draft. The editor saves everything first, then calls this. */
export async function publishFormAction(id: string): Promise<ActionResult<{ published: FormDefinition; savedAt: string }>> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  if (!formId.safeParse(id).success) return NOT_FOUND;
  const result = await data.publishDraft(user.id, id, (draft) => {
    const parsed = parseDefinition(draft);
    if (!parsed) return { error: "The form has invalid content. Reload the page." };
    if (!parsed.blocks.some(isQuestion)) return { error: "Add at least one question before publishing." };
    const [problem] = conditionProblems(parsed);
    if (problem) {
      const block = parsed.blocks.find((b) => b.id === problem.blockId);
      const label = block && "label" in block ? block.label.trim() || "Untitled question" : "a question";
      return { error: `The condition on "${label}" ${problem.message}.` };
    }
    return { definition: prepareForPublishing(parsed) };
  });
  if (!result) return NOT_FOUND;
  if ("error" in result) return { ok: false, error: result.error, code: "invalid" };
  revalidatePath("/forms");
  revalidatePath(`/forms/${id}`, "layout");
  return { ok: true, published: result.definition, savedAt: result.updatedAt.toISOString() };
}

export async function setClosedAction(id: string, closed: boolean): Promise<ActionResult<{ savedAt: string }>> {
  const user = await requireUser();
  const savedAt = formId.safeParse(id).success ? await data.setClosed(user.id, id, closed) : null;
  if (!savedAt) return NOT_FOUND;
  revalidatePath("/forms");
  revalidatePath(`/forms/${id}`, "layout");
  return { ok: true, savedAt: savedAt.toISOString() };
}

export async function updateSettingsAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ savedAt: string }>> {
  const user = await requireUser();
  const parsed = formSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the length of the texts." };
  const savedAt = formId.safeParse(id).success ? await data.updateSettings(user.id, id, parsed.data) : null;
  if (!savedAt) return NOT_FOUND;
  revalidatePath(`/forms/${id}`, "layout");
  return { ok: true, savedAt: savedAt.toISOString() };
}

export async function deleteSubmissionAction(id: string, submissionId: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!formId.safeParse(id).success || !formId.safeParse(submissionId).success) return NOT_FOUND;
  if (!(await data.deleteSubmission(user.id, id, submissionId))) {
    return { ok: false, error: "This response was already deleted." };
  }
  revalidatePath(`/forms/${id}/results`);
  return { ok: true };
}
