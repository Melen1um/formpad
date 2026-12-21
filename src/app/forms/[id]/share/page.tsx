import type { Metadata } from "next";
import { SharePanel } from "@/features/share/share-panel";
import { requestOrigin } from "@/server/origin";

export const metadata: Metadata = { title: "Share" };

export default async function SharePage() {
  return (
    <main className="mx-auto w-full max-w-[760px] px-4 pt-8 pb-24 sm:px-6">
      <SharePanel origin={await requestOrigin()} />
    </main>
  );
}
