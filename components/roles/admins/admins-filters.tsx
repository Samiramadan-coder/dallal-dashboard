"use client";

import { useTranslations } from "next-intl";

import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import TableSearch from "@/components/common/data-table/table-search";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import { ADMIN_STATUS_TABS, adminsSearchParams } from "./search-params";

export function AdminsStatusTabs() {
  const t = useTranslations("Roles.admins.tabs");
  const [{ status }, setParams] = useUrlParams(adminsSearchParams);

  return (
    <FilterTabs
      tabs={ADMIN_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({ status: value, ...RESET_PAGE })
      }
    />
  );
}

// The search box above the table, outside its card
export function AdminsSearch() {
  const t = useTranslations("Roles.admins");
  const [params, setParams, pending] = useUrlParams(adminsSearchParams);

  return (
    <TableSearch
      value={params.search}
      pending={pending}
      placeholder={t("searchPlaceholder")}
      clearLabel={t("clearSearch")}
      onSearch={(search, options) =>
        void setParams({ search, ...RESET_PAGE }, options)
      }
    />
  );
}
