import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand";
import { UserMenu } from "@/components/user-menu";
import type { CurrentUser } from "@/server/session";

export function AppHeader({ user, children }: { user: CurrentUser; children?: ReactNode }) {
  return (
    <header data-app-header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <Wordmark href="/forms" className="shrink-0" compact={Boolean(children)} />
        <div className="flex min-w-0 flex-1 items-center gap-3">{children}</div>
        <UserMenu name={user.name} email={user.email} />
      </div>
    </header>
  );
}
