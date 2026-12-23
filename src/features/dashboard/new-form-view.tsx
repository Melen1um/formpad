import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { StartOptions } from "./start-options";

export function NewFormView() {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] font-semibold">New form</h1>
        <Link href="/forms" className={buttonClass({ variant: "ghost" })}>
          Back to your forms
        </Link>
      </div>
      <StartOptions blankLabel="Create a blank form" />
    </>
  );
}
