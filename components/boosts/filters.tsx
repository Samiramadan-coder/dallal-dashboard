"use client";

import { useTranslations } from "next-intl";

import { BOOST_TYPES } from "@/types/boosts";
import type { Country } from "@/types/countries";
import CountryFilter from "@/components/common/data-table/country-filter";
import DateRangeFilter from "@/components/common/data-table/date-range-filter";
import { ClearFilters } from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import TableSearch from "@/components/common/data-table/table-search";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  BOOST_PAYMENTS,
  BOOST_STATUSES,
  BOOST_VIEWS,
  boostsSearchParams,
  CLEAR_FILTERS,
  hasBoostFilters,
} from "./search-params";

export const useBoostsParams = () => useUrlParams(boostsSearchParams);

export function BoostsTabs() {
  const t = useTranslations("Boosts.tabs");
  const [{ view }, setParams] = useBoostsParams();

  return (
    <FilterTabs
      tabs={BOOST_VIEWS.map((value) => ({ value, label: t(value) }))}
      value={view}
      onValueChange={(value) =>
        void setParams({ view: value, ...CLEAR_FILTERS })
      }
    />
  );
}

// The search box above the table, outside its card
export function BoostsSearch() {
  const t = useTranslations("Boosts.filters");
  const [params, setParams, pending] = useBoostsParams();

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

// The country, and on the boosts tab the type, status, payment and dates,
// for the table's toolbar
export function BoostsFilters({
  countries,
}: {
  // The admin's countries
  countries: Country[];
}) {
  const t = useTranslations("Boosts.filters");
  const tStatus = useTranslations("Common.status");
  const [params, setParams] = useBoostsParams();

  return (
    <>
      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("country")}
        allLabel={t("allCountries")}
      />

      {params.view === "boosts" && (
        <>
          <FilterSelect
            label={t("type")}
            allLabel={t("allTypes")}
            value={params.type}
            options={BOOST_TYPES.map((value) => ({
              value,
              label: t(`types.${value}`),
            }))}
            onChange={(type) => void setParams({ type, ...RESET_PAGE })}
          />

          <FilterSelect
            label={t("status")}
            allLabel={t("allStatuses")}
            value={params.status}
            options={BOOST_STATUSES.map((value) => ({
              value,
              label: tStatus(value),
            }))}
            onChange={(status) => void setParams({ status, ...RESET_PAGE })}
          />

          <FilterSelect
            label={t("pay")}
            allLabel={t("allPayments")}
            value={params.pay}
            options={BOOST_PAYMENTS.map((value) => ({
              value,
              label: t(`payments.${value}`),
            }))}
            onChange={(pay) => void setParams({ pay, ...RESET_PAGE })}
          />

          <DateRangeFilter
            label={t("dates")}
            value={{ from: params.from, to: params.to }}
            onChange={(range) => void setParams({ ...range, ...RESET_PAGE })}
          />
        </>
      )}

      {hasBoostFilters(params) && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}
    </>
  );
}
