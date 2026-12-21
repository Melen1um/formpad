import Link from "next/link";
import { Wordmark } from "@/components/brand";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-5 py-5 sm:px-8">
        <Wordmark />
      </header>
      <main className="mx-auto w-full max-w-[640px] flex-1 px-5 pt-[12vh] pb-16">
        <h1 className="text-[26px] font-semibold sm:text-[34px]">This page does not exist</h1>
        <p className="mt-3 max-w-[520px] text-[16px] text-muted">
          The link may be mistyped, or the form was deleted. If someone shared it with you, ask them for a new
          link.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/forms" className={buttonClass({ variant: "primary", size: "lg" })}>
            Go to your forms
          </Link>
          <Link href="/" className={buttonClass({ size: "lg" })}>
            Formpad home
          </Link>
        </div>
      </main>
    </div>
  );
}
