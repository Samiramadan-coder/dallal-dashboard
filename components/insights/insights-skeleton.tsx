import { Skeleton } from "@/components/ui/skeleton";

// Placeholder for the analytics and revenue pages: a row of tiles, then
// pairs of panels
export default function InsightsSkeleton({
  tiles = 4,
  panels = 4,
}: {
  tiles?: number;
  panels?: number;
}) {
  return (
    <div aria-busy className="flex flex-col gap-6">
      {tiles > 0 && (
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-4 w-28" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: tiles }, (_, i) => (
              <div
                key={i}
                className="flex flex-col gap-2.5 rounded-xl border border-border bg-card px-4 py-3.5"
              >
                <Skeleton className="h-2.5 w-24" />
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-2.5 w-32" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: panels }, (_, panel) => (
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
  );
}
