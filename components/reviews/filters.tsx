"use client";

import { useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import CountryFilter from "@/components/common/data-table/country-filter";
import {
  ClearFilters,
  FilterChip,
  FilterSpinner,
} from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import TableSearch from "@/components/common/data-table/table-search";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  CLEAR_FILTERS,
  FLAG_OPTIONS,
  hasReviewFilters,
  MAX_RATINGS,
  REVIEW_VISIBILITY_TABS,
  reviewsSearchParams,
} from "./search-params";

export const useReviewsParams = () => useUrlParams(reviewsSearchParams);

export function ReviewsVisibilityTabs() {
  const t = useTranslations("Reviews.tabs");
  const [{ visibility }, setParams] = useReviewsParams();

  return (
    <FilterTabs
      tabs={REVIEW_VISIBILITY_TABS.map((value) => ({
        value,
        label: t(value),
      }))}
      value={visibility}
      onValueChange={(value) =>
        void setParams({ visibility: value, ...RESET_PAGE })
      }
    />
  );
}

// The search box above the table, outside its card
export function ReviewsSearch() {
  const t = useTranslations("Reviews.filters");
  const [params, setParams, pending] = useReviewsParams();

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

// Store, flag, country, rating and one seller, for the table's toolbar
export function ReviewsFilters({
  countries,
  stores,
  searchable,
}: {
  // The admin's countries
  countries: Country[];
  // The stores that have reviews
  stores: { id: number; name: string }[];
  // Off when there are too many reviews to search in the dashboard
  searchable: boolean;
}) {
  const t = useTranslations("Reviews.filters");
  const tFlags = useTranslations("Reviews.flags");
  const [params, setParams, pending] = useReviewsParams();

  return (
    <>
      <FilterSelect
        label={t("store")}
        allLabel={t("allStores")}
        value={params.store === null ? null : String(params.store)}
        options={stores.map((item) => ({
          value: String(item.id),
          label: item.name,
        }))}
        fallback={t("storeChip", { id: String(params.store) })}
        onChange={(store) =>
          void setParams({ store: store ? Number(store) : null, ...RESET_PAGE })
        }
        className="w-44"
      />

      {searchable && (
        <FilterSelect
          label={t("flag")}
          value={params.flag}
          options={FLAG_OPTIONS.map((value) => ({
            value,
            label: value === "all" ? t("allFlags") : tFlags(value),
          }))}
          onChange={(flag) => void setParams({ flag, ...RESET_PAGE })}
        />
      )}

      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("country")}
        allLabel={t("allCountries")}
      />

      <FilterSelect
        label={t("rating")}
        allLabel={t("allRatings")}
        value={params.rating === null ? null : String(params.rating)}
        options={MAX_RATINGS.map((rating) => ({
          value: String(rating),
          label: t("maxRating", { rating }),
        }))}
        onChange={(next) =>
          void setParams({
            rating: MAX_RATINGS.find((value) => String(value) === next) ?? null,
            ...RESET_PAGE,
          })
        }
        className="w-36"
      />

      {params.seller !== null && (
        <FilterChip
          label={t("sellerChip", { id: String(params.seller) })}
          clearLabel={t("clearSeller")}
          onClear={() => void setParams({ seller: null, ...RESET_PAGE })}
        />
      )}

      {hasReviewFilters(params) && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}

      {pending && <FilterSpinner label={t("loading")} />}
    </>
  );
}
