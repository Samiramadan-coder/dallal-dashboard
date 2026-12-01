import { Skeleton } from "@/components/ui/skeleton";

// Loading state of a SettingsGroupView: the country select, then one card
// per section. `cards` is how many fields each card has
export default function SettingsSkeleton({ cards }: { cards: number[] }) {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-9 w-72" />

      {cards.map((fields, i) => (
        <div
          key={i}
          className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
        >
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-64" />
          </div>
          <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
            {Array.from({ length: fields }, (_, j) => (
              <div key={j} className="flex flex-col gap-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-10 w-28" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
