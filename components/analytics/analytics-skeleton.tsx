import { Skeleton } from "@/components/ui/skeleton";

// Placeholder for the analytics page: sections, each a head and a pair of cards
export default function AnalyticsSkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-8">
      {Array.from({ length: 3 }, (_, section) => (
        <div key={section} className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-lg" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-2.5 w-44" />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 2 }, (_, panel) => (
              <div
                key={panel}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3.5"
              >
                <Skeleton className="h-4 w-36" />
                {Array.from({ length: 4 }, (_, row) => (
                  <div key={row} className="flex flex-col gap-1.5">
                    <Skeleton className="h-3 w-full max-w-48" />
                    <Skeleton className="h-2 w-full rounded-full" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
