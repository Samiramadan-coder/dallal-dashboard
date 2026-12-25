"use client";

import { useTransition } from "react";
import { debounce, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";

import FilterTabs from "@/components/common/data-table/filter-tabs";
import TableSearch from "@/components/common/data-table/table-search";
import {
  ADMIN_STATUS_TABS,
  RESET_PAGE,
  adminsSearchParams,
} from "./search-params";

// Every filter writes the URL with shallow: false, so the server page
// re-runs and fetches the matching rows

export function AdminsStatusTabs() {
  const t = useTranslations("Roles.admins.tabs");
  const [{ status }, setParams] = useQueryStates(adminsSearchParams, {
    shallow: false,
  });

  return (
    <FilterTabs
      tabs={ADMIN_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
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
export function AdminsSearch() {
  const t = useTranslations("Roles.admins");
  const [pending, startTransition] = useTransition();
  const [{ search }, setParams] = useQueryStates(adminsSearchParams, {
    shallow: false,
    startTransition,
  });

  return (
    <TableSearch
      value={search}
      pending={pending}
      placeholder={t("searchPlaceholder")}
      clearLabel={t("clearSearch")}
      onSearch={(next) =>
        void setParams(
          { search: next || null, ...RESET_PAGE },
          // Clearing applies at once: no reason to keep stale results around
          { limitUrlUpdates: next ? debounce(300) : undefined },
        )
      }
    />
  );
}
