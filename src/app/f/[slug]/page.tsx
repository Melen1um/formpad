import type { Metadata } from "next";
import { EmbedResizer } from "@/features/public-form/embed-resizer";
import { FormRenderer } from "@/features/public-form/form-renderer";
import { Notice, PublicShell } from "@/features/public-form/public-shell";
import { getPublicForm } from "@/server/forms";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ embed?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const form = await getPublicForm((await params).slug);
  const title = form?.definition?.title.trim() || "Form";
  return { title: { absolute: title }, robots: { index: false, follow: false } };
}

export default async function PublicFormPage({ params, searchParams }: Props) {
  const [{ slug }, { embed }] = await Promise.all([params, searchParams]);
  const embedded = embed === "1";
  const form = await getPublicForm(slug);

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
      <PublicShell embedded={embedded}>
        <Notice title={form.definition.title.trim() || "This form"}>
          This form is closed and no longer accepts responses.
        </Notice>
      </PublicShell>
    );
  }

  return (
    <PublicShell embedded={embedded}>
      <FormRenderer slug={form.slug} definition={form.definition} settings={form.settings} embedded={embedded} />
      {embedded ? <EmbedResizer slug={form.slug} /> : null}
    </PublicShell>
  );
}
