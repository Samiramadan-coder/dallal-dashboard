"use client";

import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FilterSpinner } from "@/components/common/data-table/filter-controls";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import CountryFlag from "@/components/reusable/country-flag";
import {
  DEFAULT_RANGE,
  INSIGHT_RANGES,
  insightsSearchParams,
  type InsightRange,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

const TRIGGER =
  "min-w-40 border-border bg-card text-[13px] font-medium text-foreground focus-visible:border-secondary focus-visible:ring-secondary/20";

// Country and period, in the page header
export default function InsightsFilters({
  countries,
  range = false,
}: {
  // The admin's countries
  countries: Country[];
  // Offer the period too (the overview has none)
  range?: boolean;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Insights.filters");
  const [params, setParams, pending] = useUrlParams(insightsSearchParams);

  const selected = countries.find((item) => item.code === params.country);

  return (
    <>
      {/* One country needs no filter */}
      {countries.length > 1 && (
        // The label wraps the trigger button, so it names it for screen readers
        <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          {t("country")}
          <Select
            value={params.country ?? ALL}
            onValueChange={(v) =>
              void setParams({ country: v === ALL ? null : v })
            }
          >
            <SelectTrigger className={TRIGGER}>
              <SelectValue>
                {params.country
                  ? (selected?.name[locale] ?? params.country)
                  : t("allCountries")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("allCountries")}</SelectItem>
              {countries.map((item) => (
                <SelectItem key={item.id} value={item.code}>
                  <span className="flex items-center gap-1.5">
                    <CountryFlag src={item.flag} />
                    {item.name[locale]}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      )}

      {range && (
        <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          {t("period")}
          <Select
            value={params.range}
            onValueChange={(v) =>
              void setParams({
                range: v === DEFAULT_RANGE ? null : (v as InsightRange),
              })
            }
          >
            <SelectTrigger className={TRIGGER}>
              <SelectValue>{t(`ranges.${params.range}`)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {INSIGHT_RANGES.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`ranges.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      )}

      {pending && <FilterSpinner label={t("loading")} />}
    </>
  );
}
