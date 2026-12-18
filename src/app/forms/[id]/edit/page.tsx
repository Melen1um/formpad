import type { Metadata } from "next";
import { Editor } from "@/features/editor/editor";

export const metadata: Metadata = { title: "Edit form" };

export default function EditPage() {
  return <Editor />;
}
