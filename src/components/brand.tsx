import Link from "next/link";
import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-6", className)} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="6" fill="var(--color-accent)" />
      <path d="M7 8.5h10M7 12.5h6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <rect x="7" y="15.5" width="10" height="3" rx="1.5" fill="#fff" fillOpacity="0.55" />
    </svg>
  );
}

export function Wordmark({
  href = "/",
  className,
  compact = false,
}: {
  href?: string;
  className?: string;
  /** Hide the name on small screens, keep the mark. */
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2 rounded-full font-display text-[17px] font-semibold tracking-[-0.01em] text-ink", className)}
    >
      <LogoMark />
      <span className={compact ? "max-sm:sr-only" : undefined}>Formpad</span>
    </Link>
  );
}
