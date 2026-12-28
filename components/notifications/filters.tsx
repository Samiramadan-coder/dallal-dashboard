"use client";

import { useTransition } from "react";
import { XIcon } from "lucide-react";
import { useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import { BROADCAST_STATUSES, TEMPLATE_CATEGORIES } from "@/types/notifications";
import type { Locale } from "@/types/shared";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import {
  CLEAR_FILTERS,
  hasNotificationFilters,
  NOTIFICATION_VIEWS,
  notificationsSearchParams,
  RESET_PAGE,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

export function useNotificationsParams() {
  const [, startTransition] = useTransition();
  return useQueryStates(notificationsSearchParams, {
    shallow: false,
    startTransition,
  });
}

export function NotificationsTabs() {
  const t = useTranslations("Notifications.tabs");
  const [{ view }, setParams] = useNotificationsParams();

  return (
    <FilterTabs
      tabs={NOTIFICATION_VIEWS.map((value) => ({ value, label: t(value) }))}
      value={view}
      onValueChange={(value) =>
        void setParams({ view: value, ...CLEAR_FILTERS })
      }
    />
  );
}

function Filter({
  label,
  all,
  value,
  options,
  onChange,
}: {
  label: string;
  all: string;
  value: string | null;
  options: { value: string; label: string }[];
  onChange: (value: string | null) => void;
}) {
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? null : next)}
    >
      <SelectTrigger aria-label={label} className="h-8 w-44 bg-card text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{all}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// Country and status for the messages, category for the automatic ones
export function NotificationsFilters({
  countries,
}: {
  // The admin's countries
  countries: Country[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Notifications.filters");
  const tStatus = useTranslations("Common.status");
  const [params, setParams] = useNotificationsParams();

  return (
    <>
      {params.view === "templates" ? (
        <Filter
          label={t("category")}
          all={t("allCategories")}
          value={params.category}
          options={TEMPLATE_CATEGORIES.map((value) => ({
            value,
            label: t(`categories.${value}`),
          }))}
          onChange={(value) =>
            void setParams({
              category:
                TEMPLATE_CATEGORIES.find((item) => item === value) ?? null,
              ...RESET_PAGE,
            })
          }
        />
      ) : (
        <>
          {countries.length > 1 && (
            <Filter
              label={t("country")}
              all={t("allCountries")}
              value={params.country === null ? null : String(params.country)}
              options={countries.map((item) => ({
                value: String(item.id),
                label: item.name[locale],
              }))}
              onChange={(value) =>
                void setParams({
                  country: value === null ? null : Number(value),
                  ...RESET_PAGE,
                })
              }
            />
          )}
          <Filter
            label={t("status")}
            all={t("allStatuses")}
            value={params.status}
            options={BROADCAST_STATUSES.map((value) => ({
              value,
              label: tStatus(value),
            }))}
            onChange={(value) =>
              void setParams({
                status:
                  BROADCAST_STATUSES.find((item) => item === value) ?? null,
                ...RESET_PAGE,
              })
            }
          />
        </>
      )}

      {hasNotificationFilters(params) && (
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
    </>
  );
}
