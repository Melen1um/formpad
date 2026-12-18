import Link from "next/link";
import { Wordmark } from "@/components/brand";
import { buttonClass } from "@/components/ui/button";

// Temporary entry page; the landing page is task T18.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[880px] flex-col gap-8 px-6 py-10">
      <Wordmark />
      <h1 className="text-5xl font-semibold">Forms that feel like writing a document.</h1>
      <div className="flex gap-3">
        <Link href="/signup" className={buttonClass({ variant: "primary", size: "lg" })}>Create an account</Link>
        <Link href="/login" className={buttonClass({ size: "lg" })}>Sign in</Link>
      </div>
    </main>
  );
}
