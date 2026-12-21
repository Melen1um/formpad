import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/**
 * Placeholders with the size of the content they stand in for, so nothing jumps.
 * Text and buttons take their size from real words in the real styles, not from numbers
 * that would have to be kept in step by hand.
 */
export function SkeletonText({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className="rounded-md bg-hover box-decoration-clone text-transparent select-none">
      {children}
    </span>
  );
}

export function SkeletonButton({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex rounded-full bg-hover", className)}>
      <span className={buttonClass({ className: "invisible" })}>{children}</span>
    </span>
  );
}
