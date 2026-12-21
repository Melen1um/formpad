"use client";

import { useEffect } from "react";
import { Wordmark } from "@/components/brand";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-5 py-5 sm:px-8">
        <Wordmark />
      </header>
      <main className="mx-auto w-full max-w-[640px] flex-1 px-5 pt-[12vh] pb-16">
        <h1 className="text-[34px] font-semibold">Something went wrong</h1>
        <p className="mt-3 max-w-[520px] text-[16px] text-muted">
          Your saved work is safe. Try again, and if it keeps happening, reload the page.
        </p>
        {error.digest ? <p className="mt-2 text-[13px] text-faint">Reference: {error.digest}</p> : null}
        <Button variant="primary" size="lg" className="mt-8" onClick={reset}>
          Try again
        </Button>
      </main>
    </div>
  );
}
