import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { DemoNotice } from "@/features/dashboard/demo-notice";
import { FormList } from "@/features/dashboard/form-list";
import { NewFormButton } from "@/features/dashboard/new-form-button";
import { formStatus } from "@/lib/forms/compare";
import { timeAgo } from "@/lib/time";
import { listForms } from "@/server/forms";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Your forms" };

export default async function FormsPage() {
  const user = await requireUser("/forms");
  const items = await listForms(user.id);
  const now = new Date();
  const rows = items.map((item) => ({
    id: item.id,
    title: item.title,
    slug: item.slug,
    status: formStatus(item),
    responses: item.responses,
    edited: timeAgo(item.updatedAt, now),
  }));

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-[880px] px-4 pt-10 pb-20 sm:px-8">
        {user.email === process.env.DEMO_EMAIL ? <DemoNotice /> : null}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[32px] font-semibold">Your forms</h1>
            {rows.length > 0 ? (
              <p className="mt-1 text-sm text-muted">
                {rows.length} {rows.length === 1 ? "form" : "forms"}
              </p>
            ) : null}
          </div>
          {rows.length > 0 ? <NewFormButton /> : null}
        </div>
        {rows.length > 0 ? <FormList rows={rows} /> : <EmptyState />}
      </main>
    </>
  );
}

function EmptyState() {
  return (
    <section className="rounded-[var(--radius-panel)] border border-line bg-paper px-6 py-12 sm:px-10">
      <h2 className="text-[22px] font-semibold">Start with a blank page</h2>
      <p className="mt-2 max-w-[52ch] text-[15px] text-muted">
        Write your questions the way you write a document. Press <Kbd>/</Kbd> on an empty line to add a
        question, a choice list, a rating or a new page.
      </p>
      <div className="mt-6">
        <NewFormButton label="Create your first form" />
      </div>
    </section>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="mx-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-line-strong bg-canvas px-1.5 font-sans text-[13px] font-medium text-ink">
      {children}
    </kbd>
  );
}
