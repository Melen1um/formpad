import { Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-[760px] px-4 pt-8 pb-24 sm:px-6" role="status" aria-label="Loading">
      <div className="rounded-[var(--radius-panel)] border border-line bg-paper px-6 py-8">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="mt-4 h-4 w-full max-w-[420px]" />
        <Skeleton className="mt-6 h-11 w-full" />
      </div>
    </main>
  );
}
