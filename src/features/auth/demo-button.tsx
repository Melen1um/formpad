"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { signInDemo } from "@/server/actions/auth";

export function DemoButton({ next }: { next?: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const result = await signInDemo(next);
            if (result?.error) setError(result.error);
          })
        }
      >
        {pending ? "Opening the demo..." : "Try the demo account"}
      </Button>
      {error ? (
        <p className="text-[13px] text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
