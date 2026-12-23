"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { hasUnpublishedChanges, formStatus, type FormStatus } from "@/lib/forms/compare";
import { sanitizeLogic } from "@/lib/forms/logic";
import type { FormDefinition, FormSettings } from "@/lib/forms/schema";
import { publishFormAction, saveDraftAction, setClosedAction } from "@/server/actions/forms";
import { openDraft } from "./draft-memory";
import { SaveQueue, type SaveOutcome, type SaveState } from "./save-queue";

export type { SaveState };

type WorkspaceInit = {
  id: string;
  slug: string;
  draft: FormDefinition;
  published: FormDefinition | null;
  isClosed: boolean;
  settings: FormSettings;
  /** When the server last changed the form, to recognise an outdated copy. */
  updatedAt: string;
};

type Workspace = {
  id: string;
  slug: string;
  definition: FormDefinition;
  published: FormDefinition | null;
  isClosed: boolean;
  settings: FormSettings;
  status: FormStatus;
  hasChanges: boolean;
  saveState: SaveState;
  /** Why saving stopped, when it stopped for good. */
  saveError: string | null;
  /** Apply an edit to the latest definition. Logic that can no longer work is removed. */
  update: (edit: (definition: FormDefinition) => FormDefinition) => void;
  /** Resolves true once every pending change is stored. */
  flush: () => Promise<boolean>;
  publish: () => Promise<boolean>;
  setClosed: (closed: boolean) => Promise<boolean>;
  setSettings: (settings: FormSettings, storedAt: string) => void;
};

const WorkspaceContext = createContext<Workspace | null>(null);

export function useWorkspace(): Workspace {
  const value = use(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside FormWorkspaceProvider");
  return value;
}

const OFFLINE = "Could not reach the server. Check your connection.";

export function FormWorkspaceProvider({ init, children }: { init: WorkspaceInit; children: ReactNode }) {
  const router = useRouter();
  const [memory] = useState(() => openDraft(init.id, init));
  const [definition, setDefinition] = useState(memory.initial.draft);
  const [published, setPublished] = useState(memory.initial.published);
  const [isClosed, setIsClosedState] = useState(memory.initial.isClosed);
  const [settings, setSettingsState] = useState(memory.initial.settings);
  const [saveState, setSaveState] = useState<SaveState>(memory.unsaved ? "pending" : "saved");
  const [saveError, setSaveError] = useState<string | null>(null);

  const [queue] = useState(
    () =>
      new SaveQueue<FormDefinition>(
        memory.unsaved ? init.draft : memory.initial.draft,
        async (value): Promise<SaveOutcome> => {
          const result = await saveDraftAction(init.id, value);
          if (result.ok) {
            memory.saved(value, result.savedAt);
            return "ok";
          }
          // Retrying cannot fix a deleted form, bad content or a lost session.
          return result.code ? { fatal: result.error } : "retry";
        },
        (state, message) => {
          setSaveState(state);
          if (state === "failed" && message) {
            setSaveError(message);
            toast.error(message, { duration: Infinity });
          }
        },
      ),
  );

  // Opened from a slightly scrolled page, the browser keeps that offset and the first row
  // stays hidden under the sticky header. Larger offsets are a restored position: keep them.
  useEffect(() => {
    if (window.scrollY > 0 && window.scrollY < 160) window.scrollTo(0, 0);
  }, []);

  // Leaving the form inside the app (breadcrumb, back button) unmounts this provider:
  // send what is pending, then stop the timers.
  useEffect(() => {
    queue.resume();
    // Reopened before the last edits were stored: send them again from here.
    if (memory.unsaved && queue.current === init.draft) queue.change(memory.initial.draft);
    return () => {
      if (queue.isDirty) void queue.flush();
      queue.dispose();
    };
  }, [queue, memory, init.draft]);

  const update = useCallback(
    (edit: (definition: FormDefinition) => FormDefinition) => {
      const edited = edit(queue.current);
      if (edited === queue.current) return;
      const { definition: next, removed } = sanitizeLogic(edited);
      setDefinition(next);
      memory.edited(next);
      queue.change(next);
      if (removed.length > 0) {
        toast(
          removed.length === 1
            ? "A condition was removed because its question moved or changed."
            : `${removed.length} conditions were removed because their questions moved or changed.`,
        );
      }
    },
    [queue, memory],
  );

  const flush = useCallback(() => queue.flush(), [queue]);

  const publish = useCallback(async () => {
    // The server publishes the stored draft, so everything must be stored first.
    if (!(await queue.flush())) {
      toast.error("Your latest edits are not saved yet, so nothing was published. Try again in a moment.");
      return false;
    }
    const snapshot = queue.current;
    const result = await publishFormAction(init.id).catch(() => ({ ok: false as const, error: OFFLINE }));
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }
    setPublished(result.published);
    memory.stored({ published: result.published }, result.savedAt);
    // Publishing fills empty option labels; adopt that version unless the user kept typing.
    if (queue.current === snapshot) {
      setDefinition(result.published);
      memory.stored({ draft: result.published }, result.savedAt);
      queue.reset(result.published);
    }
    router.refresh();
    return true;
  }, [init.id, queue, memory, router]);

  const setClosed = useCallback(
    async (closed: boolean) => {
      const result = await setClosedAction(init.id, closed).catch(() => ({ ok: false as const, error: OFFLINE }));
      if (!result.ok) {
        toast.error(result.error);
        return false;
      }
      setIsClosedState(closed);
      memory.stored({ isClosed: closed }, result.savedAt);
      router.refresh();
      return true;
    },
    [init.id, memory, router],
  );

  const setSettings = useCallback(
    (next: FormSettings, storedAt: string) => {
      setSettingsState(next);
      memory.stored({ settings: next }, storedAt);
    },
    [memory],
  );

  // Warn before leaving the site with unsaved changes.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (queue.isDirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [queue]);

  // Save immediately when the tab is hidden (switching apps, closing on mobile).
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  const value = useMemo<Workspace>(
    () => ({
      id: init.id,
      slug: init.slug,
      definition,
      published,
      isClosed,
      settings,
      status: formStatus({ isPublished: published !== null, isClosed }),
      hasChanges: hasUnpublishedChanges(definition, published),
      saveState,
      saveError,
      update,
      flush,
      publish,
      setClosed,
      setSettings,
    }),
    [init.id, init.slug, definition, published, isClosed, settings, saveState, saveError, update, flush, publish, setClosed, setSettings],
  );

  return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
}
