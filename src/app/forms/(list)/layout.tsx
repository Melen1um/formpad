import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { DemoNotice } from "@/features/dashboard/demo-notice";
import { requireUser } from "@/server/session";

export default async function FormListLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/forms");
  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-[880px] px-4 pt-10 pb-20 sm:px-8">
        {user.email === process.env.DEMO_EMAIL ? <DemoNotice /> : null}
        {children}
      </main>
    </>
  );
}
