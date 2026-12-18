import type { FormDefinition } from "./schema";

/** JSON with sorted keys; null and undefined fields are dropped so they compare equal. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined && v !== null)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value);
}

/** True when a published form has edits that are not live yet. */
export function hasUnpublishedChanges(
  draft: FormDefinition,
  published: FormDefinition | null,
): boolean {
  if (published === null) return false;
  return stableStringify(draft) !== stableStringify(published);
}

export type FormStatus = "draft" | "published" | "closed";

export function formStatus(form: { isPublished: boolean; isClosed: boolean }): FormStatus {
  if (!form.isPublished) return "draft";
  return form.isClosed ? "closed" : "published";
}
