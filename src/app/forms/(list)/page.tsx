import type { Metadata } from "next";
import { FormList } from "@/features/dashboard/form-list";
import { NewFormButton } from "@/features/dashboard/new-form-button";
import { StartOptions } from "@/features/dashboard/start-options";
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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold">Your forms</h1>
          <p className="mt-1 text-sm text-muted">
            {rows.length === 0 ? "No forms yet" : `${rows.length} ${rows.length === 1 ? "form" : "forms"}`}
          </p>
        </div>
        {rows.length > 0 ? <NewFormButton /> : null}
      </div>
      {rows.length > 0 ? <FormList rows={rows} /> : <StartOptions blankLabel="Create your first form" />}
    </>
  );
}
