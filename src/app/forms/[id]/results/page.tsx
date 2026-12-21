import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { ExportMenu } from "@/features/results/export-menu";
import { ResponsesTable } from "@/features/results/responses-table";
import { Stats } from "@/features/results/stats";
import { Summary } from "@/features/results/summary";
import { cn } from "@/lib/cn";
import { buildResultsTable, completionRate, summarize } from "@/lib/forms/results";
import { formatDateTime, timeAgo } from "@/lib/time";
import { getForm, listSubmissions } from "@/server/forms";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Results" };

export default async function ResultsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const [{ id }, { view }] = await Promise.all([params, searchParams]);
  const showSummary = view !== "responses";
  const user = await requireUser(`/forms/${id}/results`);
  const form = await getForm(user.id, id);
  if (!form) notFound();

  const submissions = await listSubmissions(user.id, id);
  const definition = form.published ?? form.draft;
  const { columns, rows } = buildResultsTable(definition, submissions);
  const rate = completionRate(form.viewCount, submissions.length);
  const now = new Date();
  const latest = submissions[0]?.createdAt;

  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 pt-8 pb-24 sm:px-6">
      <Stats
        items={[
          { label: "Views", value: form.viewCount.toLocaleString("en") },
          { label: "Responses", value: submissions.length.toLocaleString("en") },
          {
            label: "Completion rate",
            value: rate === null ? "n/a" : `${Math.round(rate * 100)}%`,
            hint: "Responses per view",
          },
          { label: "Last response", value: latest ? timeAgo(latest, now, "narrow") : "None yet" },
        ]}
      />

      <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="sr-only">Results</h1>
        {submissions.length > 0 ? (
          <nav aria-label="Results view" className="inline-flex rounded-full border border-line-strong bg-paper p-1">
            {[
              { key: "summary", label: "Summary", href: `/forms/${id}/results` },
              { key: "responses", label: `Responses (${submissions.length})`, href: `/forms/${id}/results?view=responses` },
            ].map((tab) => {
              const active = (tab.key === "summary") === showSummary;
              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  prefetch
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                    active ? "bg-ink text-white" : "text-muted hover:text-ink",
                  )}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        ) : (
          <h2 className="text-[24px] font-semibold">Responses</h2>
        )}
        {submissions.length > 0 ? <ExportMenu formId={id} /> : null}
      </div>

      {submissions.length === 0 ? (
        <section className="rounded-[var(--radius-panel)] border border-line bg-paper px-6 py-10 sm:px-8">
          <h2 className="text-[20px] font-semibold">No responses yet</h2>
          <p className="mt-2 max-w-[560px] text-[15px] text-muted">
            {form.published
              ? "Responses appear here as soon as someone submits the form. Share the link to get the first one."
              : "Publish the form and share its link. Responses appear here as soon as they arrive."}
          </p>
          <Link href={`/forms/${id}/share`} className={buttonClass({ variant: "primary", className: "mt-5" })}>
            {form.published ? "Share the form" : "Publish and share"}
          </Link>
        </section>
      ) : showSummary ? (
        <Summary items={summarize(definition, submissions)} responsesHref={`/forms/${id}/results?view=responses`} />
      ) : (
        <ResponsesTable
          formId={id}
          columns={columns.map(({ blockId, label, removed }) => ({ blockId, label, removed }))}
          rows={rows.map((row) => ({
            id: row.id,
            submitted: timeAgo(row.createdAt, now),
            submittedFull: formatDateTime(row.createdAt),
            cells: row.cells,
          }))}
        />
      )}
    </main>
  );
}
