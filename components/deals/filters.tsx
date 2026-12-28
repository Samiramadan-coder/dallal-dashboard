"use client";

import { useTransition } from "react";
import Image from "next/image";
import { XIcon } from "lucide-react";
import { debounce, useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import DateRangeFilter from "@/components/common/data-table/date-range-filter";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import TableSearch from "@/components/common/data-table/table-search";
import {
  CLEAR_FILTERS,
  DEAL_SOURCES,
  DEAL_STATUSES,
  DEAL_VIEWS,
  dealsSearchParams,
  hasDealFilters,
  RESET_PAGE,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

// shallow: false re-runs the server page; the transition keeps the old rows
// up until the new ones arrive
export function useDealsParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(dealsSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

export function DealsTabs() {
  const t = useTranslations("Deals.tabs");
  const [{ view }, setParams] = useDealsParams();

  return (
    <FilterTabs
      tabs={DEAL_VIEWS.map((value) => ({ value, label: t(value) }))}
      value={view}
      onValueChange={(value) => void setParams({ view: value, ...RESET_PAGE })}
    />
  );
}

// The search box above the table, outside its card
export function DealsSearch() {
  const t = useTranslations("Deals.filters");
  const [params, setParams, pending] = useDealsParams();

  return (
    <TableSearch
      value={params.q}
      pending={pending}
      placeholder={t("search")}
      clearLabel={t("clearSearch")}
      onSearch={(next) =>
        void setParams(
          { q: next || null, ...RESET_PAGE },
          // Clearing applies at once; typing waits until it pauses
          { limitUrlUpdates: next ? debounce(300) : undefined },
        )
      }
    />
  );
}

// Country, source, status, dates and one store, for the table's toolbar
export function DealsFilters({
  countries,
}: {
  // The admin's countries
  countries: Country[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Deals.filters");
  const tStatus = useTranslations("Common.status");
  const [params, setParams] = useDealsParams();

  const country = countries.find((item) => item.id === params.country);

  return (
    <>
      {/* One country needs no filter */}
      {countries.length > 1 && (
        <Select
          value={params.country !== null ? String(params.country) : ALL}
          onValueChange={(v) =>
            void setParams({
              country: v === ALL ? null : Number(v),
              ...RESET_PAGE,
            })
          }
        >
          <SelectTrigger
            aria-label={t("country")}
            className="h-8 w-40 bg-card text-xs"
          >
            <SelectValue>
              {params.country !== null
                ? (country?.name[locale] ?? String(params.country))
                : t("allCountries")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allCountries")}</SelectItem>
            {countries.map((item) => (
              <SelectItem key={item.id} value={String(item.id)}>
                <span className="flex items-center gap-1.5">
                  <Image
                    src={item.flag}
                    alt=""
                    width={20}
                    height={14}
                    className="h-3.5 w-5 rounded-xs object-cover"
                  />
                  {item.name[locale]}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select
        value={params.source ?? ALL}
        onValueChange={(v) =>
          void setParams({
            source: DEAL_SOURCES.find((item) => item === v) ?? null,
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger
          aria-label={t("source")}
          className="h-8 w-40 bg-card text-xs"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allSources")}</SelectItem>
          {DEAL_SOURCES.map((value) => (
            <SelectItem key={value} value={value}>
              {t(`sources.${value}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.status ?? ALL}
        onValueChange={(v) =>
          void setParams({
            status: DEAL_STATUSES.find((item) => item === v) ?? null,
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger
          aria-label={t("status")}
          className="h-8 w-40 bg-card text-xs"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allStatuses")}</SelectItem>
          {DEAL_STATUSES.map((value) => (
            <SelectItem key={value} value={value}>
              {tStatus(value)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <DateRangeFilter
        label={t("dates")}
        value={{ from: params.from, to: params.to }}
        onChange={(range) => void setParams({ ...range, ...RESET_PAGE })}
      />

      {/* Set from a row's menu */}
      {params.store !== null && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={t("clearStore")}
          title={t("clearStore")}
          onClick={() => void setParams({ store: null, ...RESET_PAGE })}
        >
          {t("storeChip", { id: String(params.store) })}
          <XIcon />
        </Button>
      )}

      {hasDealFilters(params) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void setParams(CLEAR_FILTERS)}
        >
          <XIcon />
          {t("clear")}
        </Button>
      )}
    </>
  );
}
