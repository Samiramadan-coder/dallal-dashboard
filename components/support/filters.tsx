"use client";

import { useTranslations } from "next-intl";

import { SUPPORT_CATEGORIES, SUPPORT_PRIORITIES } from "@/types/support";
import {
  ClearFilters,
  FilterSpinner,
  FilterSwitch,
} from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  CLEAR_FILTERS,
  hasSupportFilters,
  SUPPORT_ASSIGNMENTS,
  SUPPORT_STATUS_TABS,
  supportSearchParams,
} from "./search-params";

export const useSupportParams = () => useUrlParams(supportSearchParams);

export function SupportStatusTabs() {
  const t = useTranslations("Support.tabs");
  const [{ status }, setParams] = useSupportParams();

  return (
    <FilterTabs
      tabs={SUPPORT_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
      value={status}
      onValueChange={(value) =>
        void setParams({ status: value, ...RESET_PAGE })
      }
    />
  );
}

// Priority, category, assignment and overdue, for the table's toolbar
export function SupportFilters() {
  const t = useTranslations("Support");
  const [params, setParams, pending] = useSupportParams();

  return (
    <>
      <FilterSelect
        label={t("filters.priority")}
        allLabel={t("filters.allPriorities")}
        value={params.priority}
        options={SUPPORT_PRIORITIES.map((value) => ({
          value,
          label: t(`priorities.${value}`),
        }))}
        onChange={(priority) => void setParams({ priority, ...RESET_PAGE })}
        className="w-36"
      />

      <FilterSelect
        label={t("filters.category")}
        allLabel={t("filters.allCategories")}
        value={params.category}
        options={SUPPORT_CATEGORIES.map((value) => ({
          value,
          label: t(`categories.${value}`),
        }))}
        onChange={(category) => void setParams({ category, ...RESET_PAGE })}
        className="w-48"
      />

      <FilterSelect
        label={t("filters.assigned")}
        allLabel={t("filters.anyAssignee")}
        value={params.assigned}
        options={SUPPORT_ASSIGNMENTS.map((value) => ({
          value,
          label: t(`assignments.${value}`),
        }))}
        onChange={(assigned) => void setParams({ assigned, ...RESET_PAGE })}
        className="w-44"
      />

      <FilterSwitch
        label={t("filters.overdue")}
        checked={params.overdue}
        onChange={(overdue) => void setParams({ overdue, ...RESET_PAGE })}
      />

      {hasSupportFilters(params) && (
        <ClearFilters
          label={t("filters.clear")}
          onClear={() => void setParams(CLEAR_FILTERS)}
        />
      )}

      {pending && <FilterSpinner label={t("filters.loading")} />}
    </>
  );
}
