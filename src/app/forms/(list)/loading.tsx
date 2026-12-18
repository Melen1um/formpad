import { Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="h-14 border-b border-line bg-paper" />
      <main className="mx-auto w-full max-w-[880px] px-4 pt-10 pb-20 sm:px-8">
        <Skeleton className="h-10 w-56" />
        <div className="mt-8 overflow-hidden rounded-[var(--radius-panel)] border border-line bg-paper">
          {[0, 1, 2].map((i) => (
            <div key={i} className="border-b border-line px-5 py-4 last:border-b-0">
              <Skeleton className="h-5 w-64" />
              <Skeleton className="mt-2.5 h-4 w-40" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
