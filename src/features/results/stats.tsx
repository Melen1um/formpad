import type { ReactNode } from "react";

export function Stats({
  items,
}: {
  items: { label: string; value: ReactNode; hint?: string }[];
}) {
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-[var(--radius-panel)] border border-line bg-paper sm:grid-cols-4">
      {items.map((item, index) => (
        <div
          key={item.label}
          className={[
            "px-5 py-4",
            index % 2 === 1 ? "border-l border-line" : "",
            index >= 2 ? "border-t border-line sm:border-t-0" : "",
            index >= 1 ? "sm:border-l" : "",
          ].join(" ")}
        >
          <dt className="text-[13px] text-muted">{item.label}</dt>
          <dd className="mt-1 font-display text-[22px] leading-9 font-semibold whitespace-nowrap tabular-nums sm:text-[26px]">{item.value}</dd>
          {item.hint ? <dd className="text-[12px] text-faint">{item.hint}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
