import "server-only";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { emptyDefinition, newSlug } from "@/lib/forms/blocks";
import {
  DEFAULT_SETTINGS,
  type AnswerSnapshot,
  type FormDefinition,
  type FormSettings,
} from "@/lib/forms/schema";
import { db } from "./db";
import { forms, submissions, type FormRow } from "./db/schema";

/**
 * Data access for forms and submissions.
 * Every function that reads or changes a creator's data takes `ownerId` and filters by it.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID_RE.test(value);

export type FormListItem = {
  id: string;
  title: string;
  slug: string;
  isPublished: boolean;
  isClosed: boolean;
  updatedAt: Date;
  responses: number;
};

export async function listForms(ownerId: string): Promise<FormListItem[]> {
  const responses = db
    .select({ formId: submissions.formId, total: count().as("total") })
    .from(submissions)
    .innerJoin(forms, eq(forms.id, submissions.formId))
    .where(eq(forms.ownerId, ownerId))
    .groupBy(submissions.formId)
    .as("responses");
  const rows = await db
    .select({
      id: forms.id,
      title: forms.title,
      slug: forms.slug,
      isPublished: sql<boolean>`${forms.published} is not null`,
      isClosed: forms.isClosed,
      updatedAt: forms.updatedAt,
      responses: sql<number>`coalesce(${responses.total}, 0)::int`,
    })
    .from(forms)
    .leftJoin(responses, eq(responses.formId, forms.id))
    .where(eq(forms.ownerId, ownerId))
    .orderBy(desc(forms.updatedAt));
  return rows;
}

export async function getForm(ownerId: string, formId: string): Promise<FormRow | null> {
  if (!isUuid(formId)) return null;
  const [row] = await db
    .select()
    .from(forms)
    .where(and(eq(forms.id, formId), eq(forms.ownerId, ownerId)))
    .limit(1);
  return row ?? null;
}

async function insertWithFreshSlug(values: Omit<typeof forms.$inferInsert, "slug">) {
  // A 10-char slug from 35 symbols almost never collides; retry just in case.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const [row] = await db
        .insert(forms)
        .values({ ...values, slug: newSlug() })
        .returning({ id: forms.id });
      if (row) return row.id;
    } catch (error) {
      if (attempt === 2 || !String(error).includes("forms_slug_unique")) throw error;
    }
  }
  throw new Error("Could not create a form");
}

/** A blank form, or one that starts from a template or an AI draft. */
export async function createForm(
  ownerId: string,
  source: { definition: FormDefinition; settings: FormSettings } | null = null,
): Promise<string> {
  const draft = source?.definition ?? emptyDefinition("");
  return insertWithFreshSlug({
    ownerId,
    title: draft.title,
    draft,
    settings: source?.settings ?? DEFAULT_SETTINGS,
  });
}

export async function duplicateForm(ownerId: string, formId: string): Promise<string | null> {
  const source = await getForm(ownerId, formId);
  if (!source) return null;
  const title = `${source.title.trim() || "Untitled form"} (copy)`.slice(0, 200);
  return insertWithFreshSlug({
    ownerId,
    title,
    draft: { ...source.draft, title },
    settings: source.settings,
  });
}

export async function renameForm(ownerId: string, formId: string, title: string): Promise<boolean> {
  if (!isUuid(formId)) return false;
  const result = await db
    .update(forms)
    .set({
      title,
      draft: sql`jsonb_set(${forms.draft}, '{title}', to_jsonb(${title}::text))`,
    })
    .where(and(eq(forms.id, formId), eq(forms.ownerId, ownerId)))
    .returning({ id: forms.id });
  return result.length > 0;
}

export async function deleteForm(ownerId: string, formId: string): Promise<boolean> {
  if (!isUuid(formId)) return false;
  const result = await db
    .delete(forms)
    .where(and(eq(forms.id, formId), eq(forms.ownerId, ownerId)))
    .returning({ id: forms.id });
  return result.length > 0;
}

export async function saveDraft(
  ownerId: string,
  formId: string,
  definition: FormDefinition,
): Promise<Date | null> {
  if (!isUuid(formId)) return null;
  const [row] = await db
    .update(forms)
    .set({ draft: definition, title: definition.title })
    .where(and(eq(forms.id, formId), eq(forms.ownerId, ownerId)))
    .returning({ updatedAt: forms.updatedAt });
  return row?.updatedAt ?? null;
}

/**
 * Make the stored draft live. The draft is read and written in one transaction with a row
 * lock, so an autosave cannot slip in between. `prepare` validates and normalises it.
 */
export async function publishDraft(
  ownerId: string,
  formId: string,
  prepare: (draft: FormDefinition) => { definition: FormDefinition } | { error: string },
): Promise<{ definition: FormDefinition; updatedAt: Date } | { error: string } | null> {
  if (!isUuid(formId)) return null;
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ draft: forms.draft })
      .from(forms)
      .where(and(eq(forms.id, formId), eq(forms.ownerId, ownerId)))
      .for("update");
    if (!row) return null;
    const prepared = prepare(row.draft);
    if ("error" in prepared) return prepared;
    const [stored] = await tx
      .update(forms)
      .set({
        draft: prepared.definition,
        title: prepared.definition.title,
        published: prepared.definition,
        publishedAt: new Date(),
      })
      .where(eq(forms.id, formId))
      .returning({ updatedAt: forms.updatedAt });
    return stored ? { ...prepared, ...stored } : null;
  });
}

export async function setClosed(ownerId: string, formId: string, closed: boolean): Promise<Date | null> {
  if (!isUuid(formId)) return null;
  const [row] = await db
    .update(forms)
    .set({ isClosed: closed })
    .where(and(eq(forms.id, formId), eq(forms.ownerId, ownerId)))
    .returning({ updatedAt: forms.updatedAt });
  return row?.updatedAt ?? null;
}

export async function updateSettings(
  ownerId: string,
  formId: string,
  settings: FormSettings,
): Promise<Date | null> {
  if (!isUuid(formId)) return null;
  const [row] = await db
    .update(forms)
    .set({ settings })
    .where(and(eq(forms.id, formId), eq(forms.ownerId, ownerId)))
    .returning({ updatedAt: forms.updatedAt });
  return row?.updatedAt ?? null;
}

// ---------- Public side (no owner, looked up by slug) ----------

export type PublicForm = {
  id: string;
  slug: string;
  definition: FormDefinition | null;
  isClosed: boolean;
  settings: FormSettings;
};

export async function getPublicForm(slug: string): Promise<PublicForm | null> {
  if (!/^[0-9a-z]{6,32}$/.test(slug)) return null;
  const [row] = await db
    .select({
      id: forms.id,
      slug: forms.slug,
      definition: forms.published,
      isClosed: forms.isClosed,
      settings: forms.settings,
    })
    .from(forms)
    .where(eq(forms.slug, slug))
    .limit(1);
  return row ?? null;
}

export async function incrementViews(slug: string): Promise<void> {
  if (!/^[0-9a-z]{6,32}$/.test(slug)) return;
  await db
    .update(forms)
    .set({ viewCount: sql`${forms.viewCount} + 1`, updatedAt: sql`${forms.updatedAt}` })
    .where(and(eq(forms.slug, slug), sql`${forms.published} is not null`));
}

export async function insertSubmission(formId: string, answers: AnswerSnapshot[]): Promise<void> {
  await db.insert(submissions).values({ formId, answers });
}

// ---------- Results (owner scoped) ----------

export async function listSubmissions(ownerId: string, formId: string) {
  if (!isUuid(formId)) return [];
  return db
    .select({ id: submissions.id, createdAt: submissions.createdAt, answers: submissions.answers })
    .from(submissions)
    .innerJoin(forms, eq(forms.id, submissions.formId))
    .where(and(eq(submissions.formId, formId), eq(forms.ownerId, ownerId)))
    .orderBy(desc(submissions.createdAt));
}

export async function deleteSubmission(
  ownerId: string,
  formId: string,
  submissionId: string,
): Promise<boolean> {
  if (!isUuid(formId) || !isUuid(submissionId)) return false;
  const owned = await getForm(ownerId, formId);
  if (!owned) return false;
  const result = await db
    .delete(submissions)
    .where(and(eq(submissions.id, submissionId), eq(submissions.formId, formId)))
    .returning({ id: submissions.id });
  return result.length > 0;
}
