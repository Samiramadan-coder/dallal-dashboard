"use client";

import { useId, useTransition } from "react";
import { XIcon } from "lucide-react";
import { useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";

import {
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  type SupportCategory,
  type SupportPriority,
} from "@/types/support";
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
  hasSupportFilters,
  RESET_PAGE,
  SUPPORT_ASSIGNMENTS,
  SUPPORT_STATUS_TABS,
  supportSearchParams,
  type SupportAssignment,
} from "./search-params";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

const TRIGGER = "h-8 bg-card text-xs";

// shallow: false re-runs the server page; the transition keeps the old rows
// up until the new ones arrive
export function useSupportParams() {
  const [pending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(supportSearchParams, {
    shallow: false,
    startTransition,
  });
  return [params, setParams, pending] as const;
}

export function SupportStatusTabs() {
  const t = useTranslations("Support.tabs");
  const [{ status }, setParams] = useSupportParams();

  return (
    <FilterTabs
      tabs={SUPPORT_STATUS_TABS.map((value) => ({ value, label: t(value) }))}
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

// Priority, category, assignment and overdue, for the table's toolbar
export function SupportFilters() {
  const t = useTranslations("Support");
  const id = useId();
  const [params, setParams, pending] = useSupportParams();

  return (
    <>
      <Select
        value={params.priority ?? ALL}
        onValueChange={(v) =>
          void setParams({
            priority: v === ALL ? null : (v as SupportPriority),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger
          aria-label={t("filters.priority")}
          className={`${TRIGGER} w-36`}
        >
          <SelectValue>
            {params.priority
              ? t(`priorities.${params.priority}`)
              : t("filters.allPriorities")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("filters.allPriorities")}</SelectItem>
          {SUPPORT_PRIORITIES.map((value) => (
            <SelectItem key={value} value={value}>
              {t(`priorities.${value}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.category ?? ALL}
        onValueChange={(v) =>
          void setParams({
            category: v === ALL ? null : (v as SupportCategory),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger
          aria-label={t("filters.category")}
          className={`${TRIGGER} w-48`}
        >
          <SelectValue>
            {params.category
              ? t(`categories.${params.category}`)
              : t("filters.allCategories")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("filters.allCategories")}</SelectItem>
          {SUPPORT_CATEGORIES.map((value) => (
            <SelectItem key={value} value={value}>
              {t(`categories.${value}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={params.assigned ?? ALL}
        onValueChange={(v) =>
          void setParams({
            assigned: v === ALL ? null : (v as SupportAssignment),
            ...RESET_PAGE,
          })
        }
      >
        <SelectTrigger
          aria-label={t("filters.assigned")}
          className={`${TRIGGER} w-44`}
        >
          <SelectValue>
            {params.assigned
              ? t(`assignments.${params.assigned}`)
              : t("filters.anyAssignee")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("filters.anyAssignee")}</SelectItem>
          {SUPPORT_ASSIGNMENTS.map((value) => (
            <SelectItem key={value} value={value}>
              {t(`assignments.${value}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <label
        htmlFor={id}
        className="flex h-8 cursor-pointer items-center gap-2 text-xs text-foreground"
      >
        <Switch
          id={id}
          size="sm"
          checked={params.overdue}
          onCheckedChange={(checked) =>
            void setParams({ overdue: checked || null, ...RESET_PAGE })
          }
        />
        {t("filters.overdue")}
      </label>

      {hasSupportFilters(params) && (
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
