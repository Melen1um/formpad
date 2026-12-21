import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { SkeletonButton, SkeletonText } from "@/components/skeleton";
import { Icon } from "@/components/ui/icon";

/** Same boxes as the page: see page.tsx and form-list.tsx. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading your forms">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold">Your forms</h1>
          <p className="mt-1 text-sm">
            <SkeletonText>4 forms</SkeletonText>
          </p>
        </div>
        <SkeletonButton>
          <Icon icon={faPlus} />
          New form
        </SkeletonButton>
      </div>
      <div className="divide-y divide-line overflow-hidden rounded-[var(--radius-panel)] border border-line bg-paper">
        {["Customer feedback", "Event registration", "Job application"].map((title) => (
          <div key={title} className="px-4 py-4 sm:px-5">
            <p className="truncate font-display text-[17px] font-semibold">
              <SkeletonText>{title}</SkeletonText>
            </p>
            <p className="mt-1.5 flex min-h-[22px] items-center text-[13px]">
              <SkeletonText>Live, 34 responses, edited today</SkeletonText>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
