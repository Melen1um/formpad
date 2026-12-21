"use client";

import {
  faArrowUpRightFromSquare,
  faCheck,
  faCircleExclamation,
  faCircleNotch,
} from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { useWorkspace, type SaveState } from "./workspace";

export function FormHeader() {
  const { id, definition, status, hasChanges, saveState, saveError, publish, flush } = useWorkspace();
  const router = useRouter();
  const [publishing, setPublishing] = useState(false);
  const title = definition.title.trim() || "Untitled form";

  async function onPublish() {
    setPublishing(true);
    const firstTime = status === "draft";
    const ok = await publish();
    setPublishing(false);
    if (!ok) return;
    if (firstTime) {
      toast("Your form is live. Share the link to collect responses.");
      router.push(`/forms/${id}/share`);
    } else {
      toast("Changes published");
    }
  }

  async function onPreview() {
    // Open the tab synchronously so pop-up blockers allow it, then point it at the preview.
    const tab = window.open("about:blank", "_blank");
    await flush();
    if (tab) tab.location.href = `/preview/${id}`;
    else router.push(`/preview/${id}`);
  }

  const publishLabel =
    status === "draft" ? "Publish" : hasChanges ? "Publish changes" : "Published";

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
        <span className="hidden text-line-strong sm:inline" aria-hidden="true">
          /
        </span>
        <Link href="/forms" className="hidden text-muted hover:text-ink sm:inline">
          Forms
        </Link>
        <span className="hidden text-line-strong sm:inline" aria-hidden="true">
          /
        </span>
        <span className="truncate font-medium text-ink" title={title}>
          {title}
        </span>
      </nav>
      <span className="hidden md:inline-flex">
        <StatusBadge status={status} />
      </span>
      <SaveIndicator state={saveState} error={saveError} />
      {/* Last in the row: it appears with the first edit and must not push anything. */}
      {status !== "draft" && hasChanges ? (
        <span className="hidden text-[13px] text-warning lg:inline">Unpublished changes</span>
      ) : null}
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <Button variant="ghost" size="sm" onClick={onPreview} aria-label="Preview">
          <Icon icon={faArrowUpRightFromSquare} />
          <span className="hidden sm:inline">Preview</span>
        </Button>
        <Button
          variant={status === "draft" || hasChanges ? "accent" : "secondary"}
          size="sm"
          disabled={publishing || (status !== "draft" && !hasChanges)}
          onClick={onPublish}
          aria-label={publishLabel}
          // One width for every label, so the buttons next to it stay where they are.
          className="min-w-[96px] sm:min-w-[136px]"
        >
          <span className="sm:hidden">{hasChanges ? "Publish" : publishLabel}</span>
          <span className="max-sm:hidden">{publishing ? "Publishing..." : publishLabel}</span>
        </Button>
      </div>
    </div>
  );
}

function SaveIndicator({ state, error }: { state: SaveState; error: string | null }) {
  const text =
    state === "saved"
      ? "Saved"
      : state === "failed"
        ? "Not saved"
        : state === "error"
          ? "Not saved, retrying"
          : "Saving...";
  const bad = state === "error" || state === "failed";
  return (
    <span
      role="status"
      aria-live="polite"
      title={error ?? text}
      className={cn("inline-flex shrink-0 items-center gap-1.5 text-[13px]", bad ? "text-danger" : "text-faint")}
    >
      {state === "saved" ? (
        <Icon icon={faCheck} />
      ) : bad ? (
        <Icon icon={faCircleExclamation} />
      ) : (
        <Icon icon={faCircleNotch} spin />
      )}
      {/* Phones show the icon only; the text stays available to screen readers. */}
      <span className="max-sm:sr-only sm:min-w-[54px]">{text}</span>
    </span>
  );
}

const TABS = [
  { slug: "edit", label: "Edit" },
  { slug: "share", label: "Share" },
  { slug: "results", label: "Results" },
  { slug: "settings", label: "Settings" },
] as const;

export function FormTabs() {
  const { id } = useWorkspace();
  const pathname = usePathname();
  return (
    <nav aria-label="Form sections" className="border-b border-line bg-paper">
      <ul className="flex gap-1 overflow-x-auto px-2 sm:px-4">
        {TABS.map((tab) => {
          const href = `/forms/${id}/${tab.slug}`;
          const active = pathname.startsWith(href);
          return (
            <li key={tab.slug}>
              <Link
                href={href}
                // Edit, Share and Settings show the form already in memory: load them ahead
                // and switch at once. Results always come fresh, with their own placeholder.
                prefetch={tab.slug === "results" ? null : true}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-11 items-center px-3 text-sm font-medium transition-colors",
                  "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:transition-colors",
                  active ? "text-ink after:bg-ink" : "text-muted after:bg-transparent hover:text-ink",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
