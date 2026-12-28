"use client";

import { useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import CountryFilter from "@/components/common/data-table/country-filter";
import DateRangeFilter from "@/components/common/data-table/date-range-filter";
import {
  ClearFilters,
  FilterChip,
} from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import TableSearch from "@/components/common/data-table/table-search";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  CLEAR_FILTERS,
  DEAL_SOURCES,
  DEAL_STATUSES,
  DEAL_VIEWS,
  dealsSearchParams,
  hasDealFilters,
} from "./search-params";

export const useDealsParams = () => useUrlParams(dealsSearchParams);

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
      onSearch={(q, options) => void setParams({ q, ...RESET_PAGE }, options)}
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
  const t = useTranslations("Deals.filters");
  const tStatus = useTranslations("Common.status");
  const [params, setParams] = useDealsParams();

  return (
    <>
      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("country")}
        allLabel={t("allCountries")}
      />

      <FilterSelect
        label={t("source")}
        allLabel={t("allSources")}
        value={params.source}
        options={DEAL_SOURCES.map((value) => ({
          value,
          label: t(`sources.${value}`),
        }))}
        onChange={(source) => void setParams({ source, ...RESET_PAGE })}
      />

      <FilterSelect
        label={t("status")}
        allLabel={t("allStatuses")}
        value={params.status}
        options={DEAL_STATUSES.map((value) => ({
          value,
          label: tStatus(value),
        }))}
        onChange={(status) => void setParams({ status, ...RESET_PAGE })}
      />

      <DateRangeFilter
        label={t("dates")}
        value={{ from: params.from, to: params.to }}
        onChange={(range) => void setParams({ ...range, ...RESET_PAGE })}
      />

      {params.store !== null && (
        <FilterChip
          label={t("storeChip", { id: String(params.store) })}
          clearLabel={t("clearStore")}
          onClear={() => void setParams({ store: null, ...RESET_PAGE })}
        />
      )}

      {hasDealFilters(params) && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}
    </>
  );
}
