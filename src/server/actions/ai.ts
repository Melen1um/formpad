"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PROMPT_LIMIT, draftForm } from "@/server/ai";
import { createForm } from "@/server/forms";
import { requireUser } from "@/server/session";
import type { ActionResult } from "./forms";

const MESSAGES = {
  user_limit: "You have used today's AI drafts. Start from a template or a blank page.",
  total_limit: "AI drafts are used up for today. Start from a template or a blank page.",
  unclear: "That does not sound like a form yet. Say who fills it in and what you want to know.",
  unavailable: "The draft could not be written right now. Try again, or start from a template.",
} as const;

/** Writes a draft from a description and stores it as a new form of the signed-in user. */
export async function draftFormAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser("/forms/new");
  const description = z.string().trim().min(1).max(PROMPT_LIMIT).safeParse(input);
  if (!description.success) return { ok: false, error: `Use up to ${PROMPT_LIMIT} characters.` };
  const draft = await draftForm(user.id, description.data);
  if (!draft.ok) return { ok: false, error: MESSAGES[draft.reason] };
  const id = await createForm(user.id, draft);
  revalidatePath("/forms");
  return { ok: true, id };
}
