import type { Metadata } from "next";
import { NewFormView } from "@/features/dashboard/new-form-view";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "New form" };

export default async function NewFormPage() {
  await requireUser("/forms/new");
  return <NewFormView />;
}
