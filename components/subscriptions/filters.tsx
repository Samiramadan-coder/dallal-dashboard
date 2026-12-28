"use client";

import { useTransition } from "react";
import { XIcon } from "lucide-react";
import { debounce, useQueryStates } from "nuqs";
import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { Plan } from "@/types/subscriptions";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import CountryFilter from "@/components/common/data-table/country-filter";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import TableSearch from "@/components/common/data-table/table-search";
import {
  CLEAR_PAYMENT_FILTERS,
  CLEAR_SUBSCRIPTION_FILTERS,
  hasPaymentFilters,
  PAYMENT_SOURCES,
  PAYMENT_STATUSES,
  PAYMENT_TABS,
  RESET_PAGE,
  SUBSCRIPTION_STATUS_TABS,
  paymentsSearchParams,
  subscriptionsSearchParams,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

const TRIGGER = "h-8 bg-card text-xs";

// Every filter writes the URL with shallow: false, so the server page
// re-runs and fetches the matching rows; the transition keeps the old rows
// up until the new ones arrive
function useSubscriptionsParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(subscriptionsSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

function usePaymentsParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(paymentsSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

export function SubscriptionStatusTabs() {
  const t = useTranslations("Subscriptions.subscriptions.tabs");
  const [{ status }, setParams] = useSubscriptionsParams();

  return (
    <FilterTabs
      tabs={SUBSCRIPTION_STATUS_TABS.map((value) => ({
        value,
        label: t(value),
      }))}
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

// The search box above the table, outside its card
export function SubscriptionsSearch() {
  const t = useTranslations("Subscriptions.filters");
  const [params, setParams, pending] = useSubscriptionsParams();

  return (
    <TableSearch
      value={params.q}
      pending={pending}
      placeholder={t("search")}
      clearLabel={t("clearSearch")}
      onSearch={(next) =>
        void setParams(
          { q: next || null, ...RESET_PAGE },
          // Clearing applies at once; typing waits until it pauses
          { limitUrlUpdates: next ? debounce(300) : undefined },
        )
      }
    />
  );
}

// Plan and country, for the subscriptions table's toolbar
export function SubscriptionsFilters({
  plans,
  countries,
}: {
  plans: Pick<Plan, "id" | "key" | "name">[];
  // The admin's countries
  countries: Country[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Subscriptions.filters");
  const [params, setParams, pending] = useSubscriptionsParams();

  // The labels are SelectValue's children so the server HTML already shows
  // the choice, and a value from a link that isn't in the list still reads
  const plan = plans.find((item) => item.key === params.plan);
  const planName = params.plan
    ? (plan?.name[locale] ?? params.plan)
    : t("allPlans");

  const filtered =
    params.q !== "" || params.plan !== null || params.country !== null;

  return (
    <>
      {plans.length > 0 && (
        <Select
          value={params.plan ?? ALL}
          onValueChange={(v) =>
            void setParams({ plan: v === ALL ? null : v, ...RESET_PAGE })
          }
        >
          <SelectTrigger aria-label={t("plan")} className={`${TRIGGER} w-40`}>
            <SelectValue>{planName}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allPlans")}</SelectItem>
            {plans.map((item) => (
              <SelectItem key={item.id} value={item.key}>
                {item.name[locale]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("country")}
        allLabel={t("allCountries")}
      />

      {filtered && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void setParams(CLEAR_SUBSCRIPTION_FILTERS)}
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

export function PaymentTabs() {
  const t = useTranslations("Subscriptions.payments.tabs");
  const [{ tab }, setParams] = usePaymentsParams();

  return (
    <FilterTabs
      tabs={PAYMENT_TABS.map((value) => ({ value, label: t(value) }))}
      value={tab}
      onValueChange={(value) =>
        void setParams({ tab: value === "all" ? null : value, ...RESET_PAGE })
      }
    />
  );
}

// Status, source and country, for the payments table's toolbar
export function PaymentsFilters({
  countries,
}: {
  // The admin's countries
  countries: Country[];
}) {
  const t = useTranslations("Subscriptions.filters");
  const tStatus = useTranslations("Common.status");
  const [params, setParams, pending] = usePaymentsParams();

  return (
    <>
      <Select
        value={params.status ?? ALL}
        onValueChange={(v) =>
          void setParams({
            status: v === ALL ? null : (v as (typeof PAYMENT_STATUSES)[number]),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger aria-label={t("status")} className={`${TRIGGER} w-40`}>
          <SelectValue>
            {params.status ? tStatus(params.status) : t("allStatuses")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allStatuses")}</SelectItem>
          {PAYMENT_STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              {tStatus(status)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.source ?? ALL}
        onValueChange={(v) =>
          void setParams({
            source: v === ALL ? null : (v as (typeof PAYMENT_SOURCES)[number]),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger aria-label={t("source")} className={`${TRIGGER} w-40`}>
          <SelectValue>
            {params.source ? t(`sources.${params.source}`) : t("allSources")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allSources")}</SelectItem>
          {PAYMENT_SOURCES.map((source) => (
            <SelectItem key={source} value={source}>
              {t(`sources.${source}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("country")}
        allLabel={t("allCountries")}
      />

      {hasPaymentFilters(params) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void setParams(CLEAR_PAYMENT_FILTERS)}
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
