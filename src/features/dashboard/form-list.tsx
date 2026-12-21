"use client";

import {
  faChartColumn,
  faClone,
  faEllipsis,
  faLink,
  faPen,
  faTrashCan,
  faICursor,
} from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, DialogShell } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import type { FormStatus } from "@/lib/forms/compare";
import { LIMITS } from "@/lib/forms/schema";
import { deleteFormAction, duplicateFormAction, renameFormAction } from "@/server/actions/forms";

export type FormListRow = {
  id: string;
  title: string;
  slug: string;
  status: FormStatus;
  responses: number;
  edited: string;
};

export function FormList({ rows }: { rows: FormListRow[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-panel)] border border-line bg-paper">
      {rows.map((row) => (
        <FormListItem key={row.id} row={row} />
      ))}
    </ul>
  );
}

function FormListItem({ row }: { row: FormListRow }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const title = row.title.trim() || "Untitled form";

  function copyLink() {
    const url = `${window.location.origin}/f/${row.slug}`;
    navigator.clipboard.writeText(url).then(
      () => toast("Link copied"),
      () => toast.error("Could not copy. The link is " + url),
    );
  }

  function duplicate() {
    start(async () => {
      const result = await duplicateFormAction(row.id);
      if (result.ok) {
        toast("Copy created");
        router.refresh();
      } else toast.error(result.error);
    });
  }

  return (
    <li className="group relative flex items-center gap-4 px-4 py-4 transition-colors hover:bg-hover sm:px-5" aria-busy={pending}>
      <div className="min-w-0 flex-1">
        <Link
          href={`/forms/${row.id}/edit`}
          prefetch
          className="block truncate font-display text-[17px] font-semibold text-ink after:absolute after:inset-0 after:content-['']"
        >
          <span className={row.title.trim() ? undefined : "text-muted"}>{title}</span>
        </Link>
        <div className="mt-1.5 flex items-center gap-x-3 text-[13px] whitespace-nowrap text-muted">
          <StatusBadge status={row.status} />
          <span>
            {row.responses} {row.responses === 1 ? "response" : "responses"}
          </span>
          <span className="min-w-0 truncate">Edited {row.edited}</span>
        </div>
      </div>

      <Link
        href={`/forms/${row.id}/results`}
        className="relative z-10 hidden h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink-soft hover:bg-paper hover:text-ink sm:inline-flex"
      >
        <Icon icon={faChartColumn} />
        Results
      </Link>

      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative z-10" aria-label={`Actions for ${title}`}>
            <Icon icon={faEllipsis} />
          </Button>
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem icon={<Icon icon={faPen} />} onSelect={() => router.push(`/forms/${row.id}/edit`)}>
            Edit
          </MenuItem>
          <MenuItem icon={<Icon icon={faChartColumn} />} onSelect={() => router.push(`/forms/${row.id}/results`)}>
            Results
          </MenuItem>
          <MenuItem icon={<Icon icon={faLink} />} disabled={row.status === "draft"} onSelect={copyLink}>
            Copy public link
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={<Icon icon={faICursor} />} onSelect={() => setRenaming(true)}>
            Rename
          </MenuItem>
          <MenuItem icon={<Icon icon={faClone} />} onSelect={duplicate}>
            Duplicate
          </MenuItem>
          <MenuItem danger icon={<Icon icon={faTrashCan} />} onSelect={() => setConfirmDelete(true)}>
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete "${title}"?`}
        description={
          row.responses > 0
            ? `The form and its ${row.responses} ${row.responses === 1 ? "response" : "responses"} will be deleted. This cannot be undone.`
            : "The form will be deleted. This cannot be undone."
        }
        confirmLabel="Delete form"
        onConfirm={async () => {
          const result = await deleteFormAction(row.id);
          if (result.ok) {
            toast("Form deleted");
            router.refresh();
          } else toast.error(result.error);
        }}
      />
      <RenameDialog open={renaming} onOpenChange={setRenaming} id={row.id} title={row.title} />
    </li>
  );
}

function RenameDialog({
  open,
  onOpenChange,
  id,
  title,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  id: string;
  title: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("title") ?? "");
    start(async () => {
      const result = await renameFormAction(id, value);
      if (result.ok) {
        onOpenChange(false);
        router.refresh();
      } else toast.error(result.error);
    });
  }
  return (
    <DialogShell open={open} onOpenChange={onOpenChange} title="Rename form">
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field label="Title" htmlFor={`rename-${id}`}>
          <Input id={`rename-${id}`} name="title" defaultValue={title} maxLength={LIMITS.title} autoFocus />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={pending}>
            Save
          </Button>
        </div>
      </form>
    </DialogShell>
  );
}
