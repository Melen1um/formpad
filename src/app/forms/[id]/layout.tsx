import { notFound } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { FormHeader, FormTabs } from "@/features/editor/form-header";
import { FormWorkspaceProvider } from "@/features/editor/workspace";
import { getForm } from "@/server/forms";
import { requireUser } from "@/server/session";

export default async function FormLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const { id } = await params;
  const user = await requireUser(`/forms/${id}/edit`);
  const form = await getForm(user.id, id);
  if (!form) notFound();

  return (
    <FormWorkspaceProvider
      key={form.id}
      init={{
        id: form.id,
        slug: form.slug,
        draft: form.draft,
        published: form.published,
        isClosed: form.isClosed,
        settings: form.settings,
        updatedAt: form.updatedAt.toISOString(),
      }}
    >
      <div className="sticky top-0 z-30">
        <AppHeader user={user}>
          <FormHeader />
        </AppHeader>
        <FormTabs />
      </div>
      {children}
    </FormWorkspaceProvider>
  );
}
