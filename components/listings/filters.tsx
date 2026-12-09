"use client";

import { useTransition } from "react";
import Image from "next/image";
import { XIcon } from "lucide-react";
import { useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

import type { Translated } from "@/types/categories";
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
  LISTING_STATUS_TABS,
  RESET_PAGE,
  listingsSearchParams,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

export type CategoryOption = { key: string; name: Translated };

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

// Country and category, for the table's toolbar
export function ListingsFilters({
  countries,
  categories,
}: {
  // The admin's countries
  countries: Country[];
  // Empty when the admin can't read the catalog: the filter hides
  categories: CategoryOption[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Listings.filters");
  const [params, setParams, pending] = useListingsParams();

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

  const filtered = params.country !== null || params.category !== null;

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
