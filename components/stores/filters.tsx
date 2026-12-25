"use client";

import { useTransition } from "react";
import Image from "next/image";
import { XIcon } from "lucide-react";
import { debounce, useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

import type { City, Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import TableSearch from "@/components/common/data-table/table-search";
import {
  CLEAR_FILTERS,
  RESET_PAGE,
  STORE_STATUS_TABS,
  storesSearchParams,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

// Every filter writes the URL with shallow: false, so the server page
// re-runs and fetches the matching rows; the transition keeps the old rows
// up until the new ones arrive
function useStoresParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(storesSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

export function StoresStatusTabs() {
  const t = useTranslations("Stores.tabs");
  const [{ status }, setParams] = useStoresParams();

  return (
    <FilterTabs
      tabs={STORE_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({
          status: value === "all" ? null : value,
          ...RESET_PAGE,
        })
      }
    />
  );
}

// The search box above the table, outside its card
export function StoresSearch() {
  const t = useTranslations("Stores.filters");
  const [params, setParams, pending] = useStoresParams();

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

// Search, country and city, for the table's toolbar
export function StoresFilters({
  countries,
  cities,
}: {
  // The admin's countries
  countries: Country[];
  // The chosen country's cities (or the only country's); empty hides the
  // city filter
  cities: City[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Stores.filters");
  const [params, setParams, pending] = useStoresParams();

  const country = countries.find((item) => item.id === params.country);
  const countryName =
    params.country !== null
      ? (country?.name[locale] ?? String(params.country))
      : t("allCountries");

  const city = cities.find((item) => item.id === params.city);
  const cityName =
    params.city !== null
      ? (city?.name[locale] ?? String(params.city))
      : t("allCities");

  const filtered =
    params.q !== "" || params.country !== null || params.city !== null;

  return (
    <>
      {/* One country needs no filter */}
      {countries.length > 1 && (
        <Select
          value={params.country !== null ? String(params.country) : ALL}
          onValueChange={(v) =>
            void setParams({
              country: v === ALL ? null : Number(v),
              // The old city belongs to the old country
              city: null,
              ...RESET_PAGE,
            })
          }
        >
          <SelectTrigger
            aria-label={t("country")}
            className="h-8 w-40 bg-card text-xs"
          >
            <SelectValue>{countryName}</SelectValue>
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

      {cities.length > 0 && (
        <Select
          value={params.city !== null ? String(params.city) : ALL}
          onValueChange={(v) =>
            void setParams({
              city: v === ALL ? null : Number(v),
              ...RESET_PAGE,
            })
          }
        >
          <SelectTrigger
            aria-label={t("city")}
            className="h-8 w-40 bg-card text-xs"
          >
            <SelectValue>{cityName}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allCities")}</SelectItem>
            {cities.map((item) => (
              <SelectItem key={item.id} value={String(item.id)}>
                {item.name[locale]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {filtered && (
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

      {/* The server is rendering the new filters */}
      {pending && (
        <Spinner
          aria-label={t("loading")}
          className="size-3.5 text-muted-foreground"
        />
      )}
    </>
  );
}
