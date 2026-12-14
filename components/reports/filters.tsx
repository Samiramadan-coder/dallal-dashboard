"use client";

import { useId, useTransition } from "react";
import Image from "next/image";
import { XIcon } from "lucide-react";
import { useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import {
  REPORT_REASONS,
  REPORT_TARGET_TYPES,
  type ReportReason,
  type ReportTargetType,
} from "@/types/reports";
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
  hasReportFilters,
  REPORT_STATUS_TABS,
  reportsSearchParams,
  RESET_PAGE,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

const TRIGGER = "h-8 bg-card text-xs";

// shallow: false re-runs the server page; the transition keeps the old rows
// up until the new ones arrive
export function useReportsParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(reportsSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

export function ReportsStatusTabs() {
  const t = useTranslations("Reports.tabs");
  const [{ status }, setParams] = useReportsParams();

  return (
    <FilterTabs
      tabs={REPORT_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({
          status: value === "open" ? null : value,
          ...RESET_PAGE,
        })
      }
    />
  );
}

// Target, reason, country, mine and one account, for the table's toolbar
export function ReportsFilters({
  countries,
}: {
  // The admin's countries
  countries: Country[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Reports");
  const id = useId();
  const [params, setParams, pending] = useReportsParams();

  const country = countries.find((item) => item.id === params.country);

  return (
    <>
      <Select
        value={params.type ?? ALL}
        onValueChange={(v) =>
          void setParams({
            type: v === ALL ? null : (v as ReportTargetType),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger
          aria-label={t("filters.targetType")}
          className={`${TRIGGER} w-36`}
        >
          <SelectValue>
            {params.type
              ? t(`targets.${params.type}`)
              : t("filters.allTargetTypes")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("filters.allTargetTypes")}</SelectItem>
          {REPORT_TARGET_TYPES.map((value) => (
            <SelectItem key={value} value={value}>
              {t(`targets.${value}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.reason ?? ALL}
        onValueChange={(v) =>
          void setParams({
            reason: v === ALL ? null : (v as ReportReason),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger
          aria-label={t("filters.reason")}
          className={`${TRIGGER} w-48`}
        >
          <SelectValue>
            {params.reason
              ? t(`reasons.${params.reason}`)
              : t("filters.allReasons")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("filters.allReasons")}</SelectItem>
          {REPORT_REASONS.map((value) => (
            <SelectItem key={value} value={value}>
              {t(`reasons.${value}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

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
            aria-label={t("filters.country")}
            className={`${TRIGGER} w-40`}
          >
            <SelectValue>
              {params.country !== null
                ? (country?.name[locale] ?? String(params.country))
                : t("filters.allCountries")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("filters.allCountries")}</SelectItem>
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

      <label
        htmlFor={id}
        className="flex h-8 cursor-pointer items-center gap-2 text-xs text-foreground"
      >
        <Switch
          id={id}
          size="sm"
          checked={params.mine}
          onCheckedChange={(checked) =>
            void setParams({ mine: checked || null, ...RESET_PAGE })
          }
        />
        {t("filters.mine")}
      </label>

      {/* Set from a row's menu */}
      {params.user !== null && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={t("filters.clearAccount")}
          title={t("filters.clearAccount")}
          onClick={() => void setParams({ user: null, ...RESET_PAGE })}
        >
          {t("filters.accountChip", { id: String(params.user) })}
          <XIcon />
        </Button>
      )}

      {hasReportFilters(params) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void setParams(CLEAR_FILTERS)}
        >
          <XIcon />
          {t("filters.clear")}
        </Button>
      )}

      {pending && (
        <Spinner
          aria-label={t("filters.loading")}
          className="size-3.5 text-muted-foreground"
        />
      )}
    </>
  );
}
