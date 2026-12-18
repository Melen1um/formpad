import type { FormStatus } from "@/lib/forms/compare";
import { cn } from "@/lib/cn";

const STYLES: Record<FormStatus, string> = {
  draft: "border border-line-strong text-muted",
  published: "bg-accent text-white",
  closed: "bg-ink-soft text-white",
};

const LABELS: Record<FormStatus, string> = {
  draft: "Draft",
  published: "Live",
  closed: "Closed",
};

export function StatusBadge({ status, className }: { status: FormStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center rounded-full px-2.5 text-xs font-medium",
        STYLES[status],
        className,
      )}
    >
      {LABELS[status]}
    </span>
  );
}
