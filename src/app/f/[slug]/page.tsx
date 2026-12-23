import type { Metadata } from "next";
import { cache } from "react";
import { EmbedResizer } from "@/features/public-form/embed-resizer";
import { FormRenderer } from "@/features/public-form/form-renderer";
import { Notice, PublicShell } from "@/features/public-form/public-shell";
import { formIntro } from "@/lib/forms/blocks";
import { getPublicForm } from "@/server/forms";

// The title, the preview text and the page read the same form: one query per request.
const loadForm = cache(getPublicForm);

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ embed?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const form = await loadForm((await params).slug);
  // Link previews show the form itself, not Formpad.
  const title = form?.definition?.title.trim() || "Form";
  const description = !form?.definition
    ? "This form is not available."
    : form.isClosed
      ? "This form is closed."
      : formIntro(form.definition) || "Fill in this form online.";
  return {
    title: { absolute: title },
    description,
    openGraph: { type: "website", title, description },
    twitter: { card: "summary" },
    robots: { index: false, follow: false },
  };
}

export default async function PublicFormPage({ params, searchParams }: Props) {
  const [{ slug }, { embed }] = await Promise.all([params, searchParams]);
  const embedded = embed === "1";
  const form = await loadForm(slug);

  if (!form) {
    return (
      <PublicShell embedded={embedded}>
        <Notice title="This form does not exist">Check the link you were given. It may have been mistyped or the form was deleted.</Notice>
      </PublicShell>
    );
  }
  if (!form.definition) {
    return (
      <PublicShell embedded={embedded}>
        <Notice title="This form is not published yet">The owner is still working on it. Try again later.</Notice>
      </PublicShell>
    );
  }
  if (form.isClosed) {
    return (
      <PublicShell embedded={embedded} theme={form.definition.theme}>
        <Notice title={form.definition.title.trim() || "This form"}>
          This form is closed and no longer accepts responses.
        </Notice>
      </PublicShell>
    );
  }

  return (
    <PublicShell embedded={embedded} theme={form.definition.theme}>
      <FormRenderer slug={form.slug} definition={form.definition} settings={form.settings} embedded={embedded} />
      {embedded ? <EmbedResizer /> : null}
    </PublicShell>
  );
}
