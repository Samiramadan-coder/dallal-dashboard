"use client";

import { useId, useTransition } from "react";
import Image from "next/image";
import { XIcon } from "lucide-react";
import { useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

import type { City, Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { CategoryOption } from "@/components/listings/filters";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import {
  CLEAR_FILTERS,
  hasSellRequestFilters,
  RESET_PAGE,
  SELL_REQUEST_STATUS_TABS,
  SELLER_FLAGS,
  sellRequestsSearchParams,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

const TRIGGER = "h-8 bg-card text-xs";

// shallow: false re-runs the server page; the transition keeps the old rows
// up until the new ones arrive
export function useSellRequestsParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(sellRequestsSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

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
        void setParams({
          status: value === "under_review" ? null : value,
          ...RESET_PAGE,
        })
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
  const id = useId();
  const [params, setParams, pending] = useSellRequestsParams();

  const country = countries.find((item) => item.id === params.country);
  const city = cities.find((item) => item.id === params.city);
  const category = categories.find((item) => item.key === params.category);

  return (
    <>
      {/* One country needs no filter */}
      {countries.length > 1 && (
        <Select
          value={params.country !== null ? String(params.country) : ALL}
          onValueChange={(v) =>
            void setParams({
              country: v === ALL ? null : Number(v),
              // The old city belongs to the old country
              city: null,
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

      {cities.length > 0 && (
        <Select
          value={params.city !== null ? String(params.city) : ALL}
          onValueChange={(v) =>
            void setParams({
              city: v === ALL ? null : Number(v),
              ...RESET_PAGE,
            })
          }
        >
          <SelectTrigger aria-label={t("city")} className={`${TRIGGER} w-40`}>
            <SelectValue>
              {params.city !== null
                ? (city?.name[locale] ?? String(params.city))
                : t("allCities")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allCities")}</SelectItem>
            {cities.map((item) => (
              <SelectItem key={item.id} value={String(item.id)}>
                {item.name[locale]}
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
            className={`${TRIGGER} w-44`}
          >
            <SelectValue>
              {params.category !== null
                ? (category?.name[locale] ?? params.category)
                : t("allCategories")}
            </SelectValue>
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

      <label
        htmlFor={id}
        className="flex h-8 cursor-pointer items-center gap-2 text-xs text-foreground"
      >
        <Switch
          id={id}
          size="sm"
          checked={params.flagged}
          onCheckedChange={(checked) =>
            void setParams({ flagged: checked || null, ...RESET_PAGE })
          }
        />
        {t("flagged")}
      </label>

      {/* Set from a row's menu */}
      {params.user !== null && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={t("clearSeller")}
          title={t("clearSeller")}
          onClick={() => void setParams({ user: null, ...RESET_PAGE })}
        >
          {t("sellerChip", { id: String(params.user) })}
          <XIcon />
        </Button>
      )}

      {hasSellRequestFilters(params) && (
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

// Country and flag, for the flagged sellers' toolbar
export function FlaggedSellersFilters({ countries }: { countries: Country[] }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("SellRequests.filters");
  const tFlags = useTranslations("SellRequests.flags");
  const [params, setParams, pending] = useSellRequestsParams();
  const country = countries.find((item) => item.id === params.country);

  return (
    <>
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
        value={params.flag ?? ALL}
        onValueChange={(v) =>
          void setParams({
            flag: v === ALL ? null : (v as (typeof SELLER_FLAGS)[number]),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger aria-label={t("flag")} className={`${TRIGGER} w-44`}>
          <SelectValue>
            {params.flag !== null ? tFlags(params.flag) : t("allFlags")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allFlags")}</SelectItem>
          {SELLER_FLAGS.map((flag) => (
            <SelectItem key={flag} value={flag}>
              {tFlags(flag)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasSellRequestFilters(params) && (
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
