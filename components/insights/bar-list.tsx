import { cn } from "@/lib/utils";

export type BarListItem = {
  key: string;
  label: string;
  value: number;
  // What's written at the end of the row; the value when left out
  display?: string;
};

// Horizontal bars, one series: each row's label and number in text, the bar
// under it scaled to the largest value (or `max`). The numbers are always
// written, so the bars never carry the data alone
export default function BarList({
  items,
  max,
  empty,
  className,
}: {
  items: BarListItem[];
  max?: number;
  // Shown when there are no rows
  empty: string;
  className?: string;
}) {
  if (items.length === 0) {
    return <p className="py-4 text-xs text-muted-foreground">{empty}</p>;
  }

  const top = max ?? Math.max(...items.map((item) => item.value));

  return (
    <ul className={cn("flex flex-col gap-3", className)}>
      {items.map((item) => {
        const share = top > 0 ? Math.min(item.value / top, 1) : 0;
        return (
          <li key={item.key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate text-foreground">
                {item.label}
              </span>
              <span className="shrink-0 font-semibold text-foreground tabular-nums">
                {item.display ?? item.value}
              </span>
            </div>
            <div aria-hidden className="h-2 rounded-full bg-muted">
              {share > 0 && (
                <div
                  className="h-full min-w-1 rounded-full bg-secondary"
                  style={{ width: `${share * 100}%` }}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
