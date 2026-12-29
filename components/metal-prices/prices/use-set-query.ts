"use client";

import { useOptimistic, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";

// The prices page keeps its filters in the URL (?country=AE&unit=tola&
// grade=gold_21), so the server page renders the matching data. Returns
// one filter's value, a setter that changes it and keeps the rest, and
// whether the page is still loading the new value.
// The value switches at once, while the server renders, so the select
// doesn't snap back to the old choice until the new prices arrive
export function useQueryParam(
  key: "country" | "unit" | "grade",
  current: string,
  options?: { scroll?: boolean },
) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [value, setOptimistic] = useOptimistic(current);

  const set = (next: string) => {
    const query = Object.fromEntries(searchParams.entries());
    startTransition(() => {
      setOptimistic(next);
      router.replace({ pathname, query: { ...query, [key]: next } }, options);
    });
  };

  return [value, set, pending] as const;
}
