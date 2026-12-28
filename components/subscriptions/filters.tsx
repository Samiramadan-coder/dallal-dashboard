"use client";

import { useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { Plan } from "@/types/subscriptions";
import CountryFilter from "@/components/common/data-table/country-filter";
import {
  ClearFilters,
  FilterSpinner,
} from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import TableSearch from "@/components/common/data-table/table-search";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  CLEAR_PAYMENT_FILTERS,
  CLEAR_SUBSCRIPTION_FILTERS,
  hasPaymentFilters,
  PAYMENT_SOURCES,
  PAYMENT_STATUSES,
  PAYMENT_TABS,
  paymentsSearchParams,
  SUBSCRIPTION_STATUS_TABS,
  subscriptionsSearchParams,
} from "./search-params";

const useSubscriptionsParams = () => useUrlParams(subscriptionsSearchParams);
const usePaymentsParams = () => useUrlParams(paymentsSearchParams);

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
        void setParams({ status: value, ...RESET_PAGE })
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
      onSearch={(q, options) => void setParams({ q, ...RESET_PAGE }, options)}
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

  const filtered =
    params.q !== "" || params.plan !== null || params.country !== null;

  return (
    <>
      {plans.length > 0 && (
        <FilterSelect
          label={t("plan")}
          allLabel={t("allPlans")}
          value={params.plan}
          options={plans.map((item) => ({
            value: item.key,
            label: item.name[locale],
          }))}
          onChange={(plan) => void setParams({ plan, ...RESET_PAGE })}
        />
      )}

      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("country")}
        allLabel={t("allCountries")}
      />

      {filtered && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_SUBSCRIPTION_FILTERS)}
        />
      )}

      {pending && <FilterSpinner label={t("loading")} />}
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
      onValueChange={(value) => void setParams({ tab: value, ...RESET_PAGE })}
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
      <FilterSelect
        label={t("status")}
        allLabel={t("allStatuses")}
        value={params.status}
        options={PAYMENT_STATUSES.map((value) => ({
          value,
          label: tStatus(value),
        }))}
        onChange={(status) => void setParams({ status, ...RESET_PAGE })}
      />

      <FilterSelect
        label={t("source")}
        allLabel={t("allSources")}
        value={params.source}
        options={PAYMENT_SOURCES.map((value) => ({
          value,
          label: t(`sources.${value}`),
        }))}
        onChange={(source) => void setParams({ source, ...RESET_PAGE })}
      />

      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("country")}
        allLabel={t("allCountries")}
      />

      {hasPaymentFilters(params) && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_PAYMENT_FILTERS)}
        />
      )}

      {pending && <FilterSpinner label={t("loading")} />}
    </>
  );
}
