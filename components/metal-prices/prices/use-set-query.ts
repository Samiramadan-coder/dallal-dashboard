"use client";

import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";

// The prices page keeps its filters in the URL (?country=AE&unit=tola&
// grade=gold_21), so the server page renders the matching data. Changes
// one of them and keeps the rest
export function useSetQuery() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    key: "country" | "unit" | "grade",
    value: string,
    options?: { scroll?: boolean },
  ) => {
    const query = Object.fromEntries(searchParams.entries());
    router.replace({ pathname, query: { ...query, [key]: value } }, options);
  };
}
