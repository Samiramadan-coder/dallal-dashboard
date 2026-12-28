"use client";

import { useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import CountryFilter from "@/components/common/data-table/country-filter";
import {
  ClearFilters,
  FilterChip,
} from "@/components/common/data-table/filter-controls";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import TableSearch from "@/components/common/data-table/table-search";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  CLEAR_FILTERS,
  CONVERSATION_VIEWS,
  conversationsSearchParams,
  hasConversationFilters,
} from "./search-params";

export const useConversationsParams = () =>
  useUrlParams(conversationsSearchParams);

export function ConversationsTabs() {
  const t = useTranslations("Conversations.tabs");
  const [{ view }, setParams] = useConversationsParams();

  return (
    <FilterTabs
      tabs={CONVERSATION_VIEWS.map((value) => ({ value, label: t(value) }))}
      value={view}
      onValueChange={(value) => void setParams({ view: value, ...RESET_PAGE })}
    />
  );
}

// The search box above the table, outside its card
export function ConversationsSearch() {
  const t = useTranslations("Conversations.filters");
  const [params, setParams, pending] = useConversationsParams();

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

// Country and one store, for the table's toolbar
export function ConversationsFilters({
  countries,
}: {
  // The admin's countries
  countries: Country[];
}) {
  const t = useTranslations("Conversations.filters");
  const [params, setParams] = useConversationsParams();

  return (
    <>
      <CountryFilter
        countries={countries}
        value={params.country}
        onChange={(country) => void setParams({ country, ...RESET_PAGE })}
        label={t("country")}
        allLabel={t("allCountries")}
      />

      {params.store !== null && (
        <FilterChip
          label={t("storeChip", { id: String(params.store) })}
          clearLabel={t("clearStore")}
          onClear={() => void setParams({ store: null, ...RESET_PAGE })}
        />
      )}

      {hasConversationFilters(params) && (
        <ClearFilters
          label={t("clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}
    </>
  );
}
