"use client";

import { useLocale, useTranslations } from "next-intl";

import type { City, Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import CountryFilter from "@/components/common/data-table/country-filter";
import {
  ClearFilters,
  FilterSpinner,
} from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import TableSearch from "@/components/common/data-table/table-search";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  CLEAR_FILTERS,
  STORE_STATUS_TABS,
  storesSearchParams,
} from "./search-params";

const useStoresParams = () => useUrlParams(storesSearchParams);

export function StoresStatusTabs() {
  const t = useTranslations("Stores.tabs");
  const [{ status }, setParams] = useStoresParams();

  return (
    <FilterTabs
      tabs={STORE_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({ status: value, ...RESET_PAGE })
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
      onSearch={(q, options) => void setParams({ q, ...RESET_PAGE }, options)}
    />
  );
}

// Country and city, for the table's toolbar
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

  const filtered =
    params.q !== "" || params.country !== null || params.city !== null;

  return (
    <>
      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) =>
          // The old city belongs to the old country
          void setParams({ country, city: null, ...RESET_PAGE })
        }
        label={t("country")}
        allLabel={t("allCountries")}
      />

      {cities.length > 0 && (
        <FilterSelect
          label={t("city")}
          allLabel={t("allCities")}
          value={params.city === null ? null : String(params.city)}
          options={cities.map((item) => ({
            value: String(item.id),
            label: item.name[locale],
          }))}
          onChange={(city) =>
            void setParams({ city: city ? Number(city) : null, ...RESET_PAGE })
          }
        />
      )}

      {filtered && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}

      {pending && <FilterSpinner label={t("loading")} />}
    </>
  );
}
