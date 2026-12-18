import type { Metadata } from "next";
import { SettingsPanel } from "@/features/settings/settings-panel";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-[760px] px-4 pt-8 pb-24 sm:px-6">
      <SettingsPanel />
    </main>
  );
}
