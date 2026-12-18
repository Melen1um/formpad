import { cn } from "@/lib/cn";

/** Static placeholder with the size of the content it stands in for, so nothing jumps. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("rounded-[var(--radius-control)] bg-hover", className)} />;
}
