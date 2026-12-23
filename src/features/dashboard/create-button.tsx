"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { createFormAction } from "@/server/actions/forms";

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
  return (
    <form action={createFormAction} className="contents">
      {template ? <input type="hidden" name="template" value={template} /> : null}
      <Submit className={className} pendingLabel={pendingLabel}>
        {children}
      </Submit>
    </form>
  );
}

function Submit({
  className,
  children,
  pendingLabel,
}: {
  className: string;
  children: ReactNode;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending || undefined} className={className}>
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
