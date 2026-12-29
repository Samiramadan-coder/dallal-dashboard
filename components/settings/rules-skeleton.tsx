import { Skeleton } from "@/components/ui/skeleton";

// Loading state of the read-only tabs. `cards` is how many lines each has
export default function RulesSkeleton({ cards }: { cards: number[] }) {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-10 w-full rounded-xl" />
      {cards.map((lines, i) => (
        <div
          key={i}
          className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
        >
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-64" />
          </div>
          {Array.from({ length: lines }, (_, j) => (
            <Skeleton key={j} className="h-5 w-full max-w-lg" />
          ))}
        </div>
      ))}
    </div>
  );
}
