"use client";

import { useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import { REPORT_REASONS, REPORT_TARGET_TYPES } from "@/types/reports";
import CountryFilter from "@/components/common/data-table/country-filter";
import {
  ClearFilters,
  FilterChip,
  FilterSpinner,
  FilterSwitch,
} from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  CLEAR_FILTERS,
  hasReportFilters,
  REPORT_STATUS_TABS,
  reportsSearchParams,
} from "./search-params";

export const useReportsParams = () => useUrlParams(reportsSearchParams);

export function ReportsStatusTabs() {
  const t = useTranslations("Reports.tabs");
  const [{ status }, setParams] = useReportsParams();

  return (
    <FilterTabs
      tabs={REPORT_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({ status: value, ...RESET_PAGE })
      }
    />
  );
}

// Target, reason, country, mine and one account, for the table's toolbar
export function ReportsFilters({
  countries,
}: {
  // The admin's countries
  countries: Country[];
}) {
  const t = useTranslations("Reports");
  const [params, setParams, pending] = useReportsParams();

  return (
    <>
      <FilterSelect
        label={t("filters.targetType")}
        allLabel={t("filters.allTargetTypes")}
        value={params.type}
        options={REPORT_TARGET_TYPES.map((value) => ({
          value,
          label: t(`targets.${value}`),
        }))}
        onChange={(type) => void setParams({ type, ...RESET_PAGE })}
        className="w-36"
      />

      <FilterSelect
        label={t("filters.reason")}
        allLabel={t("filters.allReasons")}
        value={params.reason}
        options={REPORT_REASONS.map((value) => ({
          value,
          label: t(`reasons.${value}`),
        }))}
        onChange={(reason) => void setParams({ reason, ...RESET_PAGE })}
        className="w-48"
      />

      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("filters.country")}
        allLabel={t("filters.allCountries")}
      />

      <FilterSwitch
        label={t("filters.mine")}
        checked={params.mine}
        onChange={(mine) => void setParams({ mine, ...RESET_PAGE })}
      />

      {params.user !== null && (
        <FilterChip
          label={t("filters.accountChip", { id: String(params.user) })}
          clearLabel={t("filters.clearAccount")}
          onClear={() => void setParams({ user: null, ...RESET_PAGE })}
        />
      )}

      {hasReportFilters(params) && (
        <ClearFilters
          label={t("filters.clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}

      {pending && <FilterSpinner label={t("filters.loading")} />}
    </>
  );
}
