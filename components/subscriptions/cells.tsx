"use client";

import Image from "next/image";
import { useFormatter, useLocale } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { SubscriptionStore } from "@/types/subscriptions";

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;

// Store name with its id; "—" when the API sent no store
export function StoreCell({
  store,
}: {
  store: SubscriptionStore | null | undefined;
}) {
  const locale = useLocale() as Locale;
  if (!store) return <span className="text-muted-foreground">—</span>;

  return (
    <span className="flex flex-col gap-0.5">
      <span className="font-semibold text-foreground">
        {store.names?.[locale] || store.name}
      </span>
      <span className="text-[11px] text-muted-foreground">#{store.id}</span>
    </span>
  );
}

// Flag and code, or the raw code when the country isn't in the list
export function CountryCell({
  country,
  code,
}: {
  country: Country | null;
  code: string | null | undefined;
}) {
  const locale = useLocale() as Locale;
  if (!country) {
    return code ? code : <span className="text-muted-foreground">—</span>;
  }

  return (
    <span title={country.name[locale]} className="flex items-center gap-1.5">
      <Image
        src={country.flag}
        alt=""
        width={20}
        height={14}
        className="h-3.5 w-5 rounded-xs object-cover"
      />
      {country.code}
    </span>
  );
}

// A date, or "—"
export function DateCell({
  value,
  hint,
}: {
  value: string | null | undefined;
  // A muted line under the date, e.g. what the date is
  hint?: string;
}) {
  const format = useFormatter();
  if (!value) return <span className="text-muted-foreground">—</span>;

  return (
    <span className="flex flex-col gap-0.5">
      <span className="tabular-nums">
        {format.dateTime(new Date(value), DATE)}
      </span>
      {hint && (
        <span className="text-[11px] text-muted-foreground">{hint}</span>
      )}
    </span>
  );
}
