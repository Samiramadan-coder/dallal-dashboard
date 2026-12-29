"use client";

import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import { BROADCAST_STATUSES, TEMPLATE_CATEGORIES } from "@/types/notifications";
import type { Locale } from "@/types/shared";
import { ClearFilters } from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  CLEAR_FILTERS,
  hasNotificationFilters,
  NOTIFICATION_VIEWS,
  notificationsSearchParams,
} from "./search-params";

const useNotificationsParams = () => useUrlParams(notificationsSearchParams);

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

// Country and status for the messages, category for the automatic ones
export function NotificationsFilters({
  countries,
}: {
  // The admin's countries
  countries: Country[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Notifications.filters");
  const tFilters = useTranslations("Common.filters");
  const tStatus = useTranslations("Common.status");
  const [params, setParams] = useNotificationsParams();

  return (
    <>
      {params.view === "templates" ? (
        <FilterSelect
          label={t("category")}
          allLabel={t("allCategories")}
          value={params.category}
          options={TEMPLATE_CATEGORIES.map((value) => ({
            value,
            label: t(`categories.${value}`),
          }))}
          onChange={(category) => void setParams({ category, ...RESET_PAGE })}
          className="w-44"
        />
      ) : (
        <>
          {countries.length > 1 && (
            <FilterSelect
              label={tFilters("country")}
              allLabel={tFilters("allCountries")}
              value={params.country === null ? null : String(params.country)}
              options={countries.map((item) => ({
                value: String(item.id),
                label: item.name[locale],
              }))}
              onChange={(country) =>
                void setParams({
                  country: country ? Number(country) : null,
                  ...RESET_PAGE,
                })
              }
              className="w-44"
            />
          )}

          <FilterSelect
            label={t("status")}
            allLabel={t("allStatuses")}
            value={params.status}
            options={BROADCAST_STATUSES.map((value) => ({
              value,
              label: tStatus(value),
            }))}
            onChange={(status) => void setParams({ status, ...RESET_PAGE })}
            className="w-44"
          />
        </>
      )}

      {hasNotificationFilters(params) && (
        <ClearFilters onClear={() => void setParams(CLEAR_FILTERS)} />
      )}
    </>
  );
}
