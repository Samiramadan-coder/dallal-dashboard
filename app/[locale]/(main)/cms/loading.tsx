import { Skeleton } from "@/components/ui/skeleton";

// Static pages and the FAQ: a few cards with rows
export default function Loading() {
  return (
    <div className="flex flex-col gap-4">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-36 w-full rounded-xl" />
      ))}
    </div>
  );
}
