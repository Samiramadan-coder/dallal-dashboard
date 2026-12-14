"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { SearchIcon, XIcon } from "lucide-react";
import { debounce, useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

import type { CategoryAudience, Translated } from "@/types/categories";
import { SELLER_TYPES } from "@/types/listings";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import DateRangeFilter from "@/components/common/data-table/date-range-filter";
import PriceFilter from "./price-filter";
import {
  CLEAR_FILTERS,
  hasListingFilters,
  LISTING_STATUS_TABS,
  RESET_PAGE,
  listingsSearchParams,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

// The id loads the category's types, and the audience limits where
// "Change category" can move a listing
export type CategoryOption = {
  id: number;
  key: string;
  name: Translated;
  audience: CategoryAudience;
};

// Every filter writes the URL with shallow: false, so the server page
// re-runs and fetches the matching rows; the transition keeps the old rows
// up until the new ones arrive
function useListingsParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(listingsSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

export function ListingsStatusTabs() {
  const t = useTranslations("Listings.tabs");
  const [{ status }, setParams] = useListingsParams();

  return (
    <FilterTabs
      tabs={LISTING_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({
          status: value === "under_review" ? null : value,
          ...RESET_PAGE,
        })
      }
    />
  );
}

const TRIGGER = "h-8 bg-card text-xs";

// Search, country, category, seller, price, date and certificates to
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

  // The input answers every keystroke; the URL (and the server request it
  // triggers) waits until typing pauses
  const [value, setValue] = useState(params.q);
  // Follow the URL when it changes from elsewhere ("Clear filters", back)
  const [lastQ, setLastQ] = useState(params.q);
  if (params.q !== lastQ) {
    setLastQ(params.q);
    setValue(params.q);
  }

  function search(next: string) {
    setValue(next);
    void setParams(
      { q: next || null, ...RESET_PAGE },
      { limitUrlUpdates: next ? debounce(300) : undefined },
    );
  }

  const country = countries.find((item) => item.id === params.country);
  const countryName =
    params.country !== null
      ? (country?.name[locale] ?? String(params.country))
      : t("allCountries");

  const category = categories.find((item) => item.key === params.category);
  const categoryName =
    params.category !== null
      ? (category?.name[locale] ?? params.category)
      : t("allCategories");

  const filtered = hasListingFilters(params);

  return (
    <>
      <div className="relative w-full max-w-56">
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute inset-s-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={value}
          onChange={(event) => search(event.target.value)}
          placeholder={t("search")}
          aria-label={t("search")}
          className="h-8 ps-8 pe-8 text-xs [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => search("")}
            aria-label={t("clearSearch")}
            className="absolute inset-e-1.5 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground"
          >
            <XIcon className="size-3.5" />
          </button>
        )}
      </div>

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

      {categories.length > 0 && (
        <Select
          value={params.category ?? ALL}
          onValueChange={(v) =>
            void setParams({
              category: v === ALL ? null : v,
              ...RESET_PAGE,
            })
          }
        >
          <SelectTrigger
            aria-label={t("category")}
            className="h-8 w-44 bg-card text-xs"
          >
            <SelectValue>{categoryName}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allCategories")}</SelectItem>
            {categories.map((item) => (
              <SelectItem key={item.key} value={item.key}>
                {item.name[locale]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {!hideSellerType && (
        <Select
          value={params.seller_type ?? ALL}
          onValueChange={(v) =>
            void setParams({
              seller_type:
                v === ALL ? null : SELLER_TYPES.find((type) => type === v),
              ...RESET_PAGE,
            })
          }
        >
          <SelectTrigger aria-label={t("seller")} className={`${TRIGGER} w-36`}>
            <SelectValue>
              {params.seller_type
                ? tListings(`sellerTypes.${params.seller_type}`)
                : t("allSellers")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allSellers")}</SelectItem>
            {SELLER_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {tListings(`sellerTypes.${type}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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

      <Select
        value={params.material_status ?? ALL}
        onValueChange={(v) =>
          void setParams({
            material_status: v === "pending" ? "pending" : null,
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger
          aria-label={t("certificate")}
          className={`${TRIGGER} w-44`}
        >
          <SelectValue>
            {params.material_status
              ? t("certificatePending")
              : t("allCertificates")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allCertificates")}</SelectItem>
          <SelectItem value="pending">{t("certificatePending")}</SelectItem>
        </SelectContent>
      </Select>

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
