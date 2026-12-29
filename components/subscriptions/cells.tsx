"use client";

import { useFormatter, useLocale } from "next-intl";

import { DATE } from "@/lib/date-formats";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { SubscriptionStore } from "@/types/subscriptions";
import Dash from "@/components/reusable/dash";
import CountryLabel from "@/components/reusable/country-label";

// Store name with its id; "—" when the API sent no store
export function StoreCell({
  store,
}: {
  store: SubscriptionStore | null | undefined;
}) {
  const locale = useLocale() as Locale;
  if (!store) return <Dash />;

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
  if (!country) {
    return code ? code : <Dash />;
  }

  return <CountryLabel country={country} code />;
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
  if (!value) return <Dash />;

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
