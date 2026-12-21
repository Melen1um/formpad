import type { FormDefinition, FormSettings } from "@/lib/forms/schema";

/**
 * The newest version of each form this browser tab knows about.
 *
 * Next.js keeps rendered pages in the browser: prefetched links and the Back button can
 * hand the editor a form as it was minutes ago. Starting from that copy would hide the
 * latest edits, and the next autosave would overwrite them. So the editor compares the
 * copy it was given with what it saved itself, and starts from the newer one.
 */
export type FormSnapshot = {
  draft: FormDefinition;
  published: FormDefinition | null;
  isClosed: boolean;
  settings: FormSettings;
};

type Entry = FormSnapshot & {
  /** Server time of the last change this tab knows is stored. */
  storedAt: number;
  /** The draft has edits the server has not confirmed yet. */
  unsaved: boolean;
};

export type DraftStore = Map<string, Entry>;
const memory: DraftStore = new Map();

export function openDraft(id: string, given: FormSnapshot & { updatedAt: string }, store: DraftStore = memory) {
  const known = store.get(id);
  const givenAt = Date.parse(given.updatedAt);
  const useKnown = known !== undefined && (known.unsaved || known.storedAt > givenAt);
  const from: FormSnapshot = useKnown ? known : given;

  let current: Entry = {
    draft: from.draft,
    published: from.published,
    isClosed: from.isClosed,
    settings: from.settings,
    storedAt: useKnown ? known.storedAt : givenAt,
    unsaved: useKnown && known.unsaved,
  };
  const keep = (next: Partial<Entry>) => {
    current = { ...current, ...next };
    store.set(id, current);
  };
  const later = (time: string) => Math.max(current.storedAt, Date.parse(time));

  return {
    initial: from,
    unsaved: current.unsaved,
    /** An edit that is not stored yet. */
    edited(draft: FormDefinition) {
      keep({ draft, unsaved: true });
    },
    /** The server stored `draft`; edits made in the meantime stay unsaved. */
    saved(draft: FormDefinition, time: string) {
      keep({ storedAt: later(time), unsaved: current.unsaved && current.draft !== draft });
    },
    /** The server stored something else: published version, settings, open or closed. */
    stored(change: Partial<FormSnapshot>, time: string) {
      keep({ ...change, storedAt: later(time) });
    },
  };
}
