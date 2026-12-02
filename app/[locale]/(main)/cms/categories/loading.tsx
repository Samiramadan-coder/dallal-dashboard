import { Skeleton } from "@/components/ui/skeleton";

// Loading state of the categories page: the section tabs, then the two
// audience cards with a few category rows each
export default function Loading() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-6 border-b border-border pb-3">
        {["w-36", "w-40", "w-32", "w-36"].map((width, i) => (
          <Skeleton key={i} className={`h-4 ${width}`} />
        ))}
      </div>

      <div className="flex flex-col gap-6">
        {[3, 4].map((rows, i) => (
          <div
            key={i}
            className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-2">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-3 w-64" />
              </div>
              <Skeleton className="h-9 w-32" />
            </div>

            {Array.from({ length: rows }, (_, j) => (
              <Skeleton key={j} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
