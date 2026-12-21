import { describe, expect, it } from "vitest";
import { emptyDefinition } from "@/lib/forms/blocks";
import { DEFAULT_SETTINGS } from "@/lib/forms/schema";
import { openDraft, type DraftStore } from "./draft-memory";

const at = (minute: number) => new Date(Date.UTC(2026, 11, 22, 10, minute)).toISOString();
const given = (title: string, minute: number) => ({
  draft: emptyDefinition(title),
  published: null,
  isClosed: false,
  settings: DEFAULT_SETTINGS,
  updatedAt: at(minute),
});

describe("draft memory", () => {
  it("uses what the server sent when nothing newer is known", () => {
    const form = openDraft("a", given("One", 0), new Map());
    expect(form.initial.draft.title).toBe("One");
    expect(form.unsaved).toBe(false);
  });

  it("prefers its own saved version over an older copy of the page", () => {
    const store: DraftStore = new Map();
    const first = openDraft("a", given("One", 0), store);
    const two = emptyDefinition("Two");
    first.edited(two);
    first.saved(two, at(1));
    const again = openDraft("a", given("One", 0), store);
    expect(again.initial.draft.title).toBe("Two");
    expect(again.unsaved).toBe(false);
  });

  it("accepts a newer version from the server, for example from another device", () => {
    const store: DraftStore = new Map();
    const first = openDraft("a", given("One", 0), store);
    const two = emptyDefinition("Two");
    first.edited(two);
    first.saved(two, at(1));
    expect(openDraft("a", given("Three", 2), store).initial.draft.title).toBe("Three");
  });

  it("keeps edits that were not stored yet and says so", () => {
    const store: DraftStore = new Map();
    const first = openDraft("a", given("One", 0), store);
    const two = emptyDefinition("Two");
    first.edited(two);
    first.edited(emptyDefinition("Three"));
    first.saved(two, at(1));
    const again = openDraft("a", given("One", 0), store);
    expect(again.initial.draft.title).toBe("Three");
    expect(again.unsaved).toBe(true);
  });

  it("remembers publishing, closing and settings, and keeps forms apart", () => {
    const store: DraftStore = new Map();
    const first = openDraft("a", given("One", 0), store);
    first.stored({ published: emptyDefinition("One"), isClosed: true }, at(1));
    const again = openDraft("a", given("One", 0), store).initial;
    expect(again.published?.title).toBe("One");
    expect(again.isClosed).toBe(true);
    expect(openDraft("b", given("Other", 0), store).initial.isClosed).toBe(false);
  });
});
