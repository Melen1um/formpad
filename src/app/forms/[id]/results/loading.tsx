import { faChevronDown, faDownload } from "@fortawesome/free-solid-svg-icons";
import { SkeletonButton, SkeletonText } from "@/components/skeleton";
import { Icon } from "@/components/ui/icon";
import { Stats } from "@/features/results/stats";

const BARS = ["w-3/5", "w-2/5", "w-1/4"];

/** Same boxes as the page: see page.tsx and summary.tsx. */
export default function Loading() {
  return (
    <main
      className="mx-auto w-full max-w-[1120px] px-4 pt-8 pb-24 sm:px-6"
      role="status"
      aria-label="Loading results"
    >
      <Stats
        items={[
          { label: "Views", value: <SkeletonText>61</SkeletonText> },
          { label: "Responses", value: <SkeletonText>34</SkeletonText> },
          { label: "Completion rate", value: <SkeletonText>56%</SkeletonText>, hint: "Responses per view" },
          { label: "Last response", value: <SkeletonText>2h ago</SkeletonText> },
        ]}
      />
      <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-line-strong bg-paper p-1 text-sm font-medium text-transparent select-none" aria-hidden="true">
          <span className="rounded-full bg-hover px-4 py-1.5">Summary</span>
          <span className="px-4 py-1.5">Responses (34)</span>
        </div>
        <SkeletonButton>
          <Icon icon={faDownload} />
          Export
          <Icon icon={faChevronDown} className="text-[11px]" />
        </SkeletonButton>
      </div>
      <div className="divide-y divide-line overflow-hidden rounded-[var(--radius-panel)] border border-line bg-paper">
        {[0, 1].map((section) => (
          <div key={section} className="px-5 py-6 sm:px-7">
            <p className="text-[16px] font-semibold">
              <SkeletonText>How happy are you with it?</SkeletonText>
            </p>
            <div className="mt-5 flex flex-col gap-4" aria-hidden="true">
              {BARS.map((width) => (
                <div key={width} className={`h-2 rounded-full bg-hover ${width}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
