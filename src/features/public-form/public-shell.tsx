import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand";
import { cn } from "@/lib/cn";

/** Page frame for respondents. Embedded forms drop the frame and the footer. */
export function PublicShell({ children, embedded = false }: { children: ReactNode; embedded?: boolean }) {
  if (embedded) return <main className="bg-paper px-5 py-8 sm:px-8">{children}</main>;
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <main className={cn("mx-auto w-full max-w-[680px] flex-1 px-5 pt-12 pb-16 sm:px-8 sm:pt-20")}>{children}</main>
      <footer className="mx-auto w-full max-w-[680px] px-5 pb-8 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[13px] text-muted hover:border-line-strong hover:text-ink"
        >
          <LogoMark className="size-4" />
          Made with Formpad
        </Link>
      </footer>
    </div>
  );
}

export function Notice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="py-6">
      <h1 className="text-[30px] font-semibold">{title}</h1>
      {children ? <div className="mt-3 max-w-[600px] text-[16px] text-ink-soft">{children}</div> : null}
    </div>
  );
}
