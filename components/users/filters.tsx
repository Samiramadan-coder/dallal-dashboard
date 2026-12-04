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
  RESET_PAGE,
  USER_LEVELS,
  USER_SORTS,
  USER_STATUS_TABS,
  usersSearchParams,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

const TRIGGER = "h-8 bg-card text-xs";

// Every filter writes the URL with shallow: false, so the server page
// re-runs and fetches the matching rows; the transition keeps the old rows
// up until the new ones arrive
function useUsersParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(usersSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

export function UsersStatusTabs() {
  const t = useTranslations("Users.tabs");
  const [{ status }, setParams] = useUsersParams();

  return (
    <FilterTabs
      tabs={USER_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({
          status: value === "all" ? null : value,
          ...RESET_PAGE,
        })
      }
    />
  );
}

// Search, level, country and sort, for the table's toolbar
export function UsersFilters({ countries }: { countries: Country[] }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Users.filters");
  const [params, setParams, pending] = useUsersParams();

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
      // Clearing applies at once: no reason to keep stale results around
      { limitUrlUpdates: next ? debounce(300) : undefined },
    );
  }

  const country = params.country?.toUpperCase() ?? null;
  // The labels are SelectValue's children so the server HTML already shows
  // the choice, and a code from a link that isn't in the list still reads
  const countryName = country
    ? (countries.find((item) => item.code.toUpperCase() === country)?.name[
        locale
      ] ?? country)
    : t("allCountries");

  const filtered =
    params.q !== "" || params.level !== null || params.country !== null;

  return (
    <>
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

      <Select
        value={params.level ?? ALL}
        onValueChange={(v) =>
          void setParams({
            level: v === ALL ? null : (v as (typeof USER_LEVELS)[number]),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger aria-label={t("level")} className={`${TRIGGER} w-44`}>
          <SelectValue>
            {params.level ? t(`levels.${params.level}`) : t("allLevels")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allLevels")}</SelectItem>
          {USER_LEVELS.map((level) => (
            <SelectItem key={level} value={level}>
              {t(`levels.${level}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Empty when the role can't list countries: nothing to pick from */}
      {countries.length > 0 && (
        <Select
          value={country ?? ALL}
          onValueChange={(v) =>
            void setParams({ country: v === ALL ? null : v, ...RESET_PAGE })
          }
        >
          <SelectTrigger
            aria-label={t("country")}
            className={`${TRIGGER} w-40`}
          >
            <SelectValue>{countryName}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allCountries")}</SelectItem>
            {countries.map((item) => (
              <SelectItem key={item.id} value={item.code.toUpperCase()}>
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
        value={params.sort}
        onValueChange={(v) =>
          void setParams({
            sort: v === "newest" ? null : (v as (typeof USER_SORTS)[number]),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger aria-label={t("sort")} className={`${TRIGGER} w-36`}>
          <SelectValue>{t(`sorts.${params.sort}`)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {USER_SORTS.map((sort) => (
            <SelectItem key={sort} value={sort}>
              {t(`sorts.${sort}`)}
            </SelectItem>
          ))}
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
