import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormRenderer } from "@/features/public-form/form-renderer";
import { PublicShell } from "@/features/public-form/public-shell";
import { getForm } from "@/server/forms";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/preview/${id}`);
  const form = await getForm(user.id, id);
  if (!form) notFound();

  return (
    <>
      <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 bg-ink px-4 py-2.5 text-[13px] text-white sm:px-6">
        <span>Preview of your latest edits. Answers are checked but not saved.</span>
        <Link href={`/forms/${form.id}/edit`} className="font-medium underline">
          Back to the editor
        </Link>
      </div>
      <PublicShell theme={form.draft.theme}>
        <FormRenderer slug={form.slug} definition={form.draft} settings={form.settings} mode="preview" />
      </PublicShell>
    </>
  );
}
