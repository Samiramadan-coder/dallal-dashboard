import { Skeleton } from "@/components/ui/skeleton";

// Shaped like the overview: the queues card, then three groups of tiles
export default function Loading() {
  return (
    <div aria-busy className="flex flex-col gap-6">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3.5">
              <Skeleton className="h-5 w-6" />
              <Skeleton className="h-3 w-36" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, group) => (
          <div key={group} className="flex flex-col gap-2.5">
            <Skeleton className="h-4 w-24" />
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 2 }, (_, tile) => (
                <div
                  key={tile}
                  className="flex flex-col gap-2.5 rounded-xl border border-border bg-card px-4 py-3.5"
                >
                  <Skeleton className="h-2.5 w-24" />
                  <Skeleton className="h-6 w-14" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
