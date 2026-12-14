"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { SearchIcon, XIcon } from "lucide-react";
import { debounce, useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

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
import {
  CLEAR_FILTERS,
  FLAG_OPTIONS,
  hasReviewFilters,
  MAX_RATINGS,
  RESET_PAGE,
  REVIEW_VISIBILITY_TABS,
  reviewsSearchParams,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

const TRIGGER = "h-8 bg-card text-xs";

// shallow: false re-runs the server page; the transition keeps the old rows
// up until the new ones arrive
export function useReviewsParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(reviewsSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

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
        void setParams({
          visibility: value === "visible" ? null : value,
          ...RESET_PAGE,
        })
      }
    />
  );
}

// A filter set from a row's menu, cleared from here
function Chip({
  label,
  clearLabel,
  onClear,
}: {
  label: string;
  clearLabel: string;
  onClear: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={clearLabel}
      title={clearLabel}
      onClick={onClear}
    >
      {label}
      <XIcon />
    </Button>
  );
}

// Search, store, flag, country, rating and one seller, for the table's toolbar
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
  const locale = useLocale() as Locale;
  const t = useTranslations("Reviews.filters");
  const tFlags = useTranslations("Reviews.flags");
  const [params, setParams, pending] = useReviewsParams();

  // The input answers every keystroke; the URL waits until typing pauses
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
  const store = stores.find((item) => item.id === params.store);

  return (
    <>
      {searchable && (
        <div className="relative w-full max-w-64">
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
      )}

      <Select
        value={params.store !== null ? String(params.store) : ALL}
        onValueChange={(v) =>
          void setParams({
            store: v === ALL ? null : Number(v),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger aria-label={t("store")} className={`${TRIGGER} w-44`}>
          <SelectValue>
            {params.store !== null
              ? (store?.name ?? t("storeChip", { id: String(params.store) }))
              : t("allStores")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allStores")}</SelectItem>
          {stores.map((item) => (
            <SelectItem key={item.id} value={String(item.id)}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {searchable && (
        <Select
          value={params.flag}
          onValueChange={(v) =>
            void setParams({
              flag: FLAG_OPTIONS.find((item) => item === v) ?? null,
              ...RESET_PAGE,
            })
          }
        >
          <SelectTrigger aria-label={t("flag")} className={`${TRIGGER} w-40`}>
            <SelectValue>
              {params.flag === "all" ? t("allFlags") : tFlags(params.flag)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {FLAG_OPTIONS.map((item) => (
              <SelectItem key={item} value={item}>
                {item === "all" ? t("allFlags") : tFlags(item)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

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
            className={`${TRIGGER} w-40`}
          >
            <SelectValue>
              {params.country !== null
                ? (country?.name[locale] ?? String(params.country))
                : t("allCountries")}
            </SelectValue>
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

      <Select
        value={params.rating !== null ? String(params.rating) : ALL}
        onValueChange={(v) =>
          void setParams({
            rating: MAX_RATINGS.find((value) => String(value) === v) ?? null,
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger aria-label={t("rating")} className={`${TRIGGER} w-36`}>
          <SelectValue>
            {params.rating !== null
              ? t("maxRating", { rating: params.rating })
              : t("allRatings")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allRatings")}</SelectItem>
          {MAX_RATINGS.map((value) => (
            <SelectItem key={value} value={String(value)}>
              {t("maxRating", { rating: value })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {params.seller !== null && (
        <Chip
          label={t("sellerChip", { id: String(params.seller) })}
          clearLabel={t("clearSeller")}
          onClear={() => void setParams({ seller: null, ...RESET_PAGE })}
        />
      )}

      {hasReviewFilters(params) && (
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

      {pending && (
        <Spinner
          aria-label={t("loading")}
          className="size-3.5 text-muted-foreground"
        />
      )}
    </>
  );
}
