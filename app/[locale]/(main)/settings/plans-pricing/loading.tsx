import { Skeleton } from "@/components/ui/skeleton";

// One card per plan: limits, then the price table
export default function Loading() {
  return (
    <div aria-busy className="flex flex-col gap-4">
      {[0, 1].map((card) => (
        <div
          key={card}
          className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5"
        >
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-6" />
            ))}
          </div>
          <Skeleton className="h-32 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
