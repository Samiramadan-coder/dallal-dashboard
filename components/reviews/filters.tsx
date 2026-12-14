"use client";

import { useTransition } from "react";
import Image from "next/image";
import { XIcon } from "lucide-react";
import { useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import { Button } from "@/components/ui/button";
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

// Country, rating, one store and one seller, for the table's toolbar
export function ReviewsFilters({
  countries,
  storeName,
}: {
  // The admin's countries
  countries: Country[];
  // The filtered store's name, when a row on this page carries it
  storeName: string | null;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Reviews.filters");
  const [params, setParams, pending] = useReviewsParams();

  const country = countries.find((item) => item.id === params.country);

  return (
    <>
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

      {params.store !== null && (
        <Chip
          label={storeName ?? t("storeChip", { id: String(params.store) })}
          clearLabel={t("clearStore")}
          onClear={() => void setParams({ store: null, ...RESET_PAGE })}
        />
      )}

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
