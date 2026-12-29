import { Skeleton } from "@/components/ui/skeleton";

// Placeholder shaped like a DataTable page, for loading.tsx files: the
// search box, tabs and filters above the card, then its top row (the
// table's own button and ⚙), rows and pagination
export default function TableSkeleton({
  rows = 5,
  tabs = false,
  search = false,
  action = true,
}: {
  rows?: number;
  // A button in the card's top row (e.g. "Add city"); a table with one
  // has no filters, and one without has them
  action?: boolean;
  // A FilterTabs bar above the card
  tabs?: boolean;
  // A search box above the tabs
  search?: boolean;
}) {
  return (
    <div aria-busy className="flex flex-col gap-4">
      {search && <Skeleton className="h-9 w-full max-w-sm rounded-lg" />}

      {tabs && (
        <div className="flex gap-6">
          {["w-16", "w-20", "w-18"].map((width) => (
            <Skeleton key={width} className={`my-3 h-4 ${width}`} />
          ))}
        </div>
      )}

      {!action && <Skeleton className="h-8 w-full max-w-64 rounded-lg" />}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-end gap-2 border-b border-border px-5 py-2.5">
          <Skeleton className="size-9 rounded-lg" />
          {action && <Skeleton className="h-9 w-28 rounded-lg" />}
        </div>

        {Array.from({ length: rows }, (_, row) => (
          <div
            key={row}
            className="flex items-center gap-4 border-b border-border/60 px-5 py-4"
          >
            <Skeleton className="size-8 shrink-0 rounded-lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-3 w-40 max-w-full" />
              <Skeleton className="h-2.5 w-28 max-w-full" />
            </div>
            <Skeleton className="hidden h-3 w-24 md:block" />
            <Skeleton className="hidden h-3 w-20 md:block" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        ))}

        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <Skeleton className="h-3 w-36" />
          <div className="flex gap-1">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="size-7 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
