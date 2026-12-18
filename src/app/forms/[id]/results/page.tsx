import { faDownload } from "@fortawesome/free-solid-svg-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ResponsesTable } from "@/features/results/responses-table";
import { Stats } from "@/features/results/stats";
import { buildResultsTable, completionRate } from "@/lib/forms/results";
import { formatDateTime, timeAgo } from "@/lib/time";
import { getForm, listSubmissions } from "@/server/forms";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Results" };

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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
          { label: "Last response", value: latest ? timeAgo(latest, now) : "None yet" },
        ]}
      />

      <div className="mt-8 mb-4 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[24px] font-semibold">Responses</h1>
        {submissions.length > 0 ? (
          <a href={`/forms/${id}/results/export`} className={buttonClass({ size: "md" })} download>
            <Icon icon={faDownload} />
            Export CSV
          </a>
        ) : null}
      </div>

      {submissions.length === 0 ? (
        <section className="rounded-[var(--radius-panel)] border border-line bg-paper px-6 py-10 sm:px-8">
          <h2 className="text-[20px] font-semibold">No responses yet</h2>
          <p className="mt-2 max-w-[56ch] text-[15px] text-muted">
            {form.published
              ? "Responses appear here as soon as someone submits the form. Share the link to get the first one."
              : "Publish the form and share its link. Responses appear here as soon as they arrive."}
          </p>
          <Link href={`/forms/${id}/share`} className={buttonClass({ variant: "primary", className: "mt-5" })}>
            {form.published ? "Share the form" : "Publish and share"}
          </Link>
        </section>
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
