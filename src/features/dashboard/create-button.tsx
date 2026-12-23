"use client";

import { createContext, use, useState, type ReactNode } from "react";
import { createFormAction } from "@/server/actions/forms";

const CreatingContext = createContext<{ creating: string | null; start: (id: string | null) => void }>({
  creating: null,
  start: () => {},
});

/** Only one form is created at a time: while it is on its way, every other start waits. */
export function CreatingProvider({ children }: { children: ReactNode }) {
  const [creating, start] = useState<string | null>(null);
  return <CreatingContext value={{ creating, start }}>{children}</CreatingContext>;
}

export const useCreating = () => use(CreatingContext);

/** Creates a form (blank, or from a template) and opens it in the editor. */
export function CreateButton({
  template,
  className,
  children,
  pendingLabel,
}: {
  template?: string;
  className: string;
  children: ReactNode;
  pendingLabel?: string;
}) {
  const { creating, start } = useCreating();
  const id = template ?? "blank";
  return (
    <form action={createFormAction} onSubmit={() => start(id)} className="contents">
      {template ? <input type="hidden" name="template" value={template} /> : null}
      <button type="submit" disabled={creating !== null} aria-busy={creating === id || undefined} className={className}>
        {creating === id && pendingLabel ? pendingLabel : children}
      </button>
    </form>
  );
}
