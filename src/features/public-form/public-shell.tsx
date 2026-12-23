import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand";
import { FormCover } from "@/components/form-cover";
import { cn } from "@/lib/cn";
import type { FormTheme } from "@/lib/forms/schema";
import { resolveTheme, themeVariables } from "@/lib/forms/theme";

/** Page frame for respondents, in the form's own look. Embedded forms drop the frame and the footer. */
export function PublicShell({
  children,
  theme,
  embedded = false,
}: {
  children: ReactNode;
  theme?: FormTheme;
  embedded?: boolean;
}) {
  const { cover } = resolveTheme(theme);
  if (embedded) {
    // The cover is inside <main>: its height counts when the frame is sized.
    return (
      <div style={themeVariables(theme)} className="min-h-dvh bg-[var(--form-page)]">
        <main>
          {cover ? <FormCover cover={cover} className="h-[96px] sm:h-[120px]" /> : null}
          <div className="px-5 py-8 sm:px-8">{children}</div>
        </main>
      </div>
    );
  }
  return (
    <div style={themeVariables(theme)} className="flex min-h-dvh flex-col bg-[var(--form-page)]">
      {cover ? <FormCover cover={cover} className="h-[120px] sm:h-[200px]" /> : null}
      <main
        className={cn(
          "mx-auto w-full max-w-[680px] flex-1 px-5 pb-16 sm:px-8",
          cover ? "pt-9 sm:pt-12" : "pt-12 sm:pt-20",
        )}
      >
        {children}
      </main>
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
