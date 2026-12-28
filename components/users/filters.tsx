"use client";

import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import {
  ClearFilters,
  FilterSpinner,
} from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import TableSearch from "@/components/common/data-table/table-search";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import CountryFlag from "@/components/reusable/country-flag";
import {
  CLEAR_FILTERS,
  USER_LEVELS,
  USER_SORTS,
  USER_STATUS_TABS,
  usersSearchParams,
} from "./search-params";

const useUsersParams = () => useUrlParams(usersSearchParams);

export function UsersStatusTabs() {
  const t = useTranslations("Users.tabs");
  const [{ status }, setParams] = useUsersParams();

  return (
    <FilterTabs
      tabs={USER_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({ status: value, ...RESET_PAGE })
      }
    />
  );
}

// The search box above the table, outside its card
export function UsersSearch() {
  const t = useTranslations("Users.filters");
  const [params, setParams, pending] = useUsersParams();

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

// Level, country and sort, for the table's toolbar
export function UsersFilters({ countries }: { countries: Country[] }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Users.filters");
  const [params, setParams, pending] = useUsersParams();

  const filtered =
    params.q !== "" || params.level !== null || params.country !== null;

  return (
    <>
      <FilterSelect
        label={t("level")}
        allLabel={t("allLevels")}
        value={params.level}
        options={USER_LEVELS.map((value) => ({
          value,
          label: t(`levels.${value}`),
        }))}
        onChange={(level) => void setParams({ level, ...RESET_PAGE })}
        className="w-44"
      />

      {/* By code, not id. Empty when the role can't list countries: nothing
          to pick from */}
      {countries.length > 0 && (
        <FilterSelect
          label={t("country")}
          allLabel={t("allCountries")}
          value={params.country?.toUpperCase() ?? null}
          options={countries.map((item) => ({
            value: item.code.toUpperCase(),
            label: item.name[locale],
            icon: <CountryFlag src={item.flag} />,
          }))}
          onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        />
      )}

      <FilterSelect
        label={t("sort")}
        value={params.sort}
        options={USER_SORTS.map((value) => ({
          value,
          label: t(`sorts.${value}`),
        }))}
        onChange={(sort) => void setParams({ sort, ...RESET_PAGE })}
        className="w-36"
      />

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
