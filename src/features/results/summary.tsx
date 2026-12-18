import Link from "next/link";
import type { QuestionSummary } from "@/lib/forms/results";
import { BLOCK_META } from "@/lib/forms/blocks";

const percent = (count: number, total: number) => (total > 0 ? Math.round((count / total) * 100) : 0);

/** Per-question overview: bars for choices and ratings, latest answers for text. */
export function Summary({ items, responsesHref }: { items: QuestionSummary[]; responsesHref: string }) {
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-[var(--radius-panel)] border border-line bg-paper">
      {items.map((item) => (
        <li key={item.blockId} className="px-5 py-6 sm:px-7">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="font-sans text-[16px] font-semibold tracking-normal">{item.label}</h3>
            <p className="text-[13px] text-muted">
              {item.answered} of {item.total} answered
              <span className="sr-only">, {BLOCK_META[item.type].name}</span>
            </p>
          </div>

          {item.average !== undefined ? (
            <p className="mt-2 text-sm text-ink-soft">
              Average{" "}
              <span className="font-display text-[20px] font-semibold text-ink tabular-nums">
                {item.average.toLocaleString("en", { maximumFractionDigits: 1 })}
              </span>
              {item.type === "rating" ? " out of 5" : null}
            </p>
          ) : null}

          {item.counts ? (
            <ul className="mt-4 flex flex-col gap-2.5">
              {item.counts.map((row) => {
                // Share of the people who answered this question (several boxes can be ticked).
                const share = percent(row.count, item.answered);
                return (
                  <li key={row.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,220px)_1fr_auto]">
                    <span className="truncate text-sm text-ink">{row.label}</span>
                    <span className="order-3 col-span-2 h-2 overflow-hidden rounded-full bg-canvas sm:order-none sm:col-span-1" aria-hidden="true">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
                    </span>
                    <span className="text-right text-[13px] text-muted tabular-nums">
                      {row.count} <span className="text-faint">({share}%)</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}

          {item.latest ? (
            item.latest.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-2">
                {item.latest.map((answer, index) => (
                  <li key={index} className="rounded-[var(--radius-control)] bg-canvas px-3.5 py-2.5 text-sm text-ink-soft">
                    <span className="line-clamp-3">{answer}</span>
                  </li>
                ))}
                {item.answered > item.latest.length ? (
                  <li>
                    <Link href={responsesHref} className="text-[13px] font-medium text-ink underline">
                      All {item.answered} answers
                    </Link>
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-faint">No answers yet</p>
            )
          ) : null}
        </li>
      ))}
    </ol>
  );
}
