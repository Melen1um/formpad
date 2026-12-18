"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sanitizeLogic } from "@/lib/forms/logic";
import {
  LIMITS,
  formDefinitionSchema,
  formSettingsSchema,
  isChoice,
  isQuestion,
  type FormDefinition,
} from "@/lib/forms/schema";
import * as data from "@/server/forms";
import { requireUser } from "@/server/session";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const formId = z.string().uuid();
const NOT_FOUND = { ok: false as const, error: "This form no longer exists." };

function parseDefinition(input: unknown): FormDefinition | null {
  const parsed = formDefinitionSchema.safeParse(input);
  return parsed.success ? sanitizeLogic(parsed.data).definition : null;
}

export async function createFormAction() {
  const user = await requireUser();
  const id = await data.createForm(user.id);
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

export async function saveDraftAction(
  id: string,
  input: unknown,
): Promise<ActionResult<{ savedAt: string }>> {
  const user = await requireUser();
  if (!formId.safeParse(id).success) return NOT_FOUND;
  const definition = parseDefinition(input);
  if (!definition) return { ok: false, error: "Some changes could not be saved. Reload the page." };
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

export async function publishFormAction(id: string, input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!formId.safeParse(id).success) return NOT_FOUND;
  const parsed = parseDefinition(input);
  if (!parsed) return { ok: false, error: "The form has invalid content. Reload the page." };
  if (!parsed.blocks.some(isQuestion)) {
    return { ok: false, error: "Add at least one question before publishing." };
  }
  const definition = prepareForPublishing(parsed);
  if (!(await data.publishForm(user.id, id, definition))) return NOT_FOUND;
  revalidatePath("/forms");
  revalidatePath(`/forms/${id}`, "layout");
  return { ok: true };
}

export async function setClosedAction(id: string, closed: boolean): Promise<ActionResult> {
  const user = await requireUser();
  if (!formId.safeParse(id).success || !(await data.setClosed(user.id, id, closed))) return NOT_FOUND;
  revalidatePath("/forms");
  revalidatePath(`/forms/${id}`, "layout");
  return { ok: true };
}

export async function updateSettingsAction(id: string, input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = formSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the length of the texts." };
  if (!formId.safeParse(id).success || !(await data.updateSettings(user.id, id, parsed.data))) {
    return NOT_FOUND;
  }
  revalidatePath(`/forms/${id}`, "layout");
  return { ok: true };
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
