"use client";

import { useLocale, useTranslations } from "next-intl";

import type { CategoryAudience, Translated } from "@/types/categories";
import { SELLER_TYPES } from "@/types/listings";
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
import CountryFilter from "@/components/common/data-table/country-filter";
import DateRangeFilter from "@/components/common/data-table/date-range-filter";
import PriceFilter from "./price-filter";
import {
  CLEAR_FILTERS,
  hasListingFilters,
  LISTING_STATUS_TABS,
  listingsSearchParams,
} from "./search-params";

// The id loads the category's types, and the audience limits where
// "Change category" can move a listing
export type CategoryOption = {
  id: number;
  key: string;
  name: Translated;
  audience: CategoryAudience;
};

const useListingsParams = () => useUrlParams(listingsSearchParams);

export function ListingsStatusTabs() {
  const t = useTranslations("Listings.tabs");
  const [{ status }, setParams] = useListingsParams();

  return (
    <FilterTabs
      tabs={LISTING_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({ status: value, ...RESET_PAGE })
      }
    />
  );
}

// The search box above the table, outside its card
export function ListingsSearch() {
  const t = useTranslations("Listings.filters");
  const [params, setParams, pending] = useListingsParams();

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

// Country, category, seller, price, date and certificates to
// check, for the table's toolbar
export function ListingsFilters({
  countries,
  categories,
  hideSellerType = false,
}: {
  // The admin's countries
  countries: Country[];
  // Empty when the admin can't read the catalog: the filter hides
  categories: CategoryOption[];
  // The market page shows individuals only
  hideSellerType?: boolean;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Listings.filters");
  const tListings = useTranslations("Listings");
  const [params, setParams, pending] = useListingsParams();

  return (
    <>
      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("country")}
        allLabel={t("allCountries")}
      />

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

      {!hideSellerType && (
        <FilterSelect
          label={t("seller")}
          allLabel={t("allSellers")}
          value={params.seller_type}
          options={SELLER_TYPES.map((value) => ({
            value,
            label: tListings(`sellerTypes.${value}`),
          }))}
          onChange={(seller_type) =>
            void setParams({ seller_type, ...RESET_PAGE })
          }
          className="w-36"
        />
      )}

      <PriceFilter
        value={{ min: params.price_min, max: params.price_max }}
        onChange={({ min, max }) =>
          void setParams({ price_min: min, price_max: max, ...RESET_PAGE })
        }
      />

      <DateRangeFilter
        label={t("created")}
        value={{ from: params.from, to: params.to }}
        onChange={({ from, to }) => void setParams({ from, to, ...RESET_PAGE })}
      />

      <FilterSelect
        label={t("certificate")}
        allLabel={t("allCertificates")}
        value={params.material_status}
        options={[{ value: "pending", label: t("certificatePending") }]}
        onChange={(material_status) =>
          void setParams({ material_status, ...RESET_PAGE })
        }
        className="w-44"
      />

      {hasListingFilters(params) && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}

      {pending && <FilterSpinner label={t("loading")} />}
    </>
  );
}
