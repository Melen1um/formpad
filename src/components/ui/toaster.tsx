"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-[14px] bg-ink px-4 py-3 text-sm text-white shadow-[var(--shadow-pop)]",
          description: "text-white/70",
          actionButton: "ml-auto rounded-full bg-white/15 px-3 py-1 text-[13px] font-medium hover:bg-white/25",
          error: "bg-danger",
        },
      }}
    />
  );
}
