import { resultsToCsv } from "@/lib/forms/csv";
import { buildResultsTable } from "@/lib/forms/results";
import { auth } from "@/server/auth";
import { getForm, listSubmissions } from "@/server/forms";

function fileName(title: string, excel: boolean): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "form"}-responses${excel ? "-excel" : ""}.csv`;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return new Response("Sign in to export responses.", { status: 401 });
  const { id } = await params;
  const form = await getForm(session.user.id, id);
  if (!form) return new Response("Not found", { status: 404 });

  const excel = new URL(request.url).searchParams.get("format") === "excel";
  const submissions = await listSubmissions(session.user.id, id);
  const { columns, rows } = buildResultsTable(form.published ?? form.draft, submissions);
  return new Response(resultsToCsv(columns, rows, excel ? ";" : ","), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName(form.title, excel)}"`,
      "Cache-Control": "no-store",
    },
  });
}
