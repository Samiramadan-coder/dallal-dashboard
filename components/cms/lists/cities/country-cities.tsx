"use client";

import { ArrowUpRight, MapPinIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/types/shared";
import type { City, Country } from "@/types/countries";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import ListCard from "../list-card";

// The cities sellers and buyers pick from in one country. Read here; they
// are added and edited on the country's cities page in Settings
export default function CountryCities({
  country,
  cities,
}: {
  country: Country;
  cities: City[];
}) {
  const t = useTranslations("Cms.lists.cities");
  const locale = useLocale() as Locale;
  const sorted = [...cities].sort((a, b) => a.sort - b.sort);

  return (
    <ListCard
      icon={
        <span className="text-xs font-semibold" dir="ltr">
          {country.code}
        </span>
      }
      title={country.name[locale]}
      description={t("description", {
        count: cities.length,
        currency: country.currency ?? "",
      })}
      count={cities.length}
      action={
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="shrink-0 text-secondary hover:text-secondary"
        >
          <Link href={`/settings/countries/${country.id}/cities`}>
            {t("manage")}
            <ArrowUpRight className="rtl:-scale-x-100" />
          </Link>
        </Button>
      }
    >
      {sorted.length === 0 ? (
        <EmptyState
          framed
          size="compact"
          icon={MapPinIcon}
          title={t("empty")}
        />
      ) : (
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((city) => (
            <li
              key={city.id}
              className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
            >
              <span className="truncate text-sm font-medium text-foreground">
                {city.name[locale]}
              </span>
              {!city.is_active && (
                <StatusBadge status="inactive" label={t("inactive")} />
              )}
            </li>
          ))}
        </ol>
      )}
    </ListCard>
  );
}
