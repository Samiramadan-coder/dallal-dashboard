"use client";

import { useLocale, useTranslations } from "next-intl";

import type { City, Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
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
import type { CategoryOption } from "@/components/listings/filters";
import {
  CLEAR_FILTERS,
  hasSellRequestFilters,
  SELL_REQUEST_STATUS_TABS,
  SELLER_FLAGS,
  sellRequestsSearchParams,
} from "./search-params";

export const useSellRequestsParams = () =>
  useUrlParams(sellRequestsSearchParams);

export function SellRequestsStatusTabs() {
  const t = useTranslations("SellRequests.tabs");
  const [{ status }, setParams] = useSellRequestsParams();

  return (
    <FilterTabs
      tabs={SELL_REQUEST_STATUS_TABS.map((value) => ({
        value,
        label: t(value),
      }))}
      value={status}
      onValueChange={(value) =>
        void setParams({ status: value, ...RESET_PAGE })
      }
    />
  );
}

// Country, city, category, flagged and one seller, for the table's toolbar
export function SellRequestsFilters({
  countries,
  cities,
  categories,
}: {
  // The admin's countries
  countries: Country[];
  // The chosen country's cities (or the only country's); empty hides the
  // city filter
  cities: City[];
  // Empty when the admin can't read the catalog: the filter hides
  categories: CategoryOption[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("SellRequests.filters");
  const [params, setParams, pending] = useSellRequestsParams();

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

      {categories.length > 0 && (
        <FilterSelect
          label={t("category")}
          allLabel={t("allCategories")}
          value={params.category}
          options={categories.map((item) => ({
            value: item.key,
            label: item.name[locale],
          }))}
          onChange={(category) => void setParams({ category, ...RESET_PAGE })}
          className="w-44"
        />
      )}

      <FilterSwitch
        label={t("flagged")}
        checked={params.flagged}
        onChange={(flagged) => void setParams({ flagged, ...RESET_PAGE })}
      />

      {params.user !== null && (
        <FilterChip
          label={t("sellerChip", { id: String(params.user) })}
          clearLabel={t("clearSeller")}
          onClear={() => void setParams({ user: null, ...RESET_PAGE })}
        />
      )}

      {hasSellRequestFilters(params) && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}

      {pending && <FilterSpinner label={t("loading")} />}
    </>
  );
}

// Country and flag, for the flagged sellers' toolbar
export function FlaggedSellersFilters({ countries }: { countries: Country[] }) {
  const t = useTranslations("SellRequests.filters");
  const tFlags = useTranslations("SellRequests.flags");
  const [params, setParams, pending] = useSellRequestsParams();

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
        label={t("flag")}
        allLabel={t("allFlags")}
        value={params.flag}
        options={SELLER_FLAGS.map((value) => ({
          value,
          label: tFlags(value),
        }))}
        onChange={(flag) => void setParams({ flag, ...RESET_PAGE })}
        className="w-44"
      />

      {hasSellRequestFilters(params) && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}

      {pending && <FilterSpinner label={t("loading")} />}
    </>
  );
}
