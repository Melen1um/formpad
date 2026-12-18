import type { Metadata } from "next";
import { SharePanel } from "@/features/share/share-panel";

export const metadata: Metadata = { title: "Share" };

export default function SharePage() {
  return (
    <main className="mx-auto w-full max-w-[760px] px-4 pt-8 pb-24 sm:px-6">
      <SharePanel />
    </main>
  );
}
