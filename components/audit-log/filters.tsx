"use client";

import { XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import DateRangeFilter from "@/components/common/data-table/date-range-filter";
import {
  ClearFilters,
  FilterSpinner,
} from "@/components/common/data-table/filter-controls";
import FilterSelect from "@/components/common/data-table/filter-select";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import { useUrlParams } from "@/components/common/data-table/use-url-params";
import {
  AUDIT_ACTIONS,
  isAuditSubject,
  isSubjectAction,
} from "@/constants/audit-log";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { AuditLogAdminOption } from "@/types/audit-log";
import {
  auditLogFilters,
  auditLogSearchParams,
  CLEAR_FILTERS,
  hasAuditLogFilters,
} from "./search-params";
import { useAuditLabels } from "./use-audit-labels";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

const SUBJECTS = Object.keys(AUDIT_ACTIONS) as (keyof typeof AUDIT_ACTIONS)[];

// The audit log's filters, for the table's toolbar. They live in the URL,
// so a filtered view is a link
export default function AuditLogFilters({
  admins,
  countries,
}: {
  // null: the admin can't list admins, so the filter is hidden
  admins: AuditLogAdminOption[] | null;
  countries: Country[];
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("AuditLog.filters");
  const tFilters = useTranslations("Common.filters");
  const { actionLabel, subjectLabel } = useAuditLabels();
  const [params, setParams, pending] = useUrlParams(auditLogSearchParams);
  // The validated view, the same one the server queried with
  const filters = auditLogFilters(params);

  const subject =
    filters.subject_type && isAuditSubject(filters.subject_type)
      ? filters.subject_type
      : undefined;

  // A chosen target narrows the actions to its own
  const actionGroups = subject ? [subject] : SUBJECTS;

  // Set by a "History" link: one record's entries
  const record =
    filters.subject_id !== undefined
      ? `${filters.subject_type ? subjectLabel(filters.subject_type) : t("record")} #${filters.subject_id}`
      : null;

  return (
    <>
      {admins && (
        <FilterSelect
          label={t("admin")}
          allLabel={t("allAdmins")}
          value={filters.admin_id?.toString() ?? null}
          options={admins.map((admin) => ({
            value: String(admin.id),
            label: admin.name,
          }))}
          fallback={`#${filters.admin_id}`}
          onChange={(admin) =>
            void setParams({
              admin_id: admin ? Number(admin) : null,
              ...RESET_PAGE,
            })
          }
        />
      )}

      <FilterSelect
        label={t("subject")}
        allLabel={t("allSubjects")}
        value={filters.subject_type ?? null}
        options={SUBJECTS.map((type) => ({
          value: type as string,
          label: subjectLabel(type),
        }))}
        fallback={filters.subject_type && subjectLabel(filters.subject_type)}
        onChange={(next) => {
          // An action or a record of another target would match nothing
          const keepAction =
            next !== null &&
            filters.action !== undefined &&
            isSubjectAction(next, filters.action);
          void setParams({
            subject_type: next,
            subject_id: null,
            action: keepAction ? (filters.action ?? null) : null,
            ...RESET_PAGE,
          });
        }}
        className="w-44"
      />

      {/* Grouped by target, which FilterSelect doesn't do */}
      <Select
        value={filters.action ?? ALL}
        onValueChange={(v) =>
          void setParams({ action: v === ALL ? null : v, ...RESET_PAGE })
        }
      >
        <SelectTrigger
          aria-label={t("action")}
          className="h-8 w-48 bg-card text-xs"
        >
          <SelectValue>
            {filters.action ? actionLabel(filters.action) : t("allActions")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allActions")}</SelectItem>
          {actionGroups.map((type) => (
            <SelectGroup key={type}>
              {!subject && <SelectLabel>{subjectLabel(type)}</SelectLabel>}
              {AUDIT_ACTIONS[type].map((action) => (
                <SelectItem key={action} value={action}>
                  {actionLabel(action)}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>

      {/* Empty when the role can't list countries: nothing to pick from */}
      {countries.length > 0 && (
        <FilterSelect
          label={tFilters("country")}
          allLabel={tFilters("allCountries")}
          value={filters.country_id?.toString() ?? null}
          options={countries.map((country) => ({
            value: String(country.id),
            label: country.name[locale],
          }))}
          fallback={`#${filters.country_id}`}
          onChange={(country) =>
            void setParams({
              country_id: country ? Number(country) : null,
              ...RESET_PAGE,
            })
          }
        />
      )}

      <DateRangeFilter
        label={t("dates")}
        value={{ from: filters.from ?? null, to: filters.to ?? null }}
        onChange={(range) => void setParams({ ...range, ...RESET_PAGE })}
      />

      {record && (
        <span className="inline-flex h-8 items-center gap-1 rounded-md border border-secondary/30 bg-secondary/10 ps-2.5 pe-1 text-xs text-secondary">
          <span className="font-mono">{record}</span>
          <button
            type="button"
            onClick={() => void setParams({ subject_id: null, ...RESET_PAGE })}
            aria-label={t("removeRecord", { record })}
            title={t("removeRecord", { record })}
            className="flex size-6 items-center justify-center rounded transition-colors hover:bg-secondary/15 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <XIcon className="size-3.5" />
          </button>
        </span>
      )}

      {hasAuditLogFilters(filters) && (
        <ClearFilters onClear={() => void setParams(CLEAR_FILTERS)} />
      )}

      {pending && <FilterSpinner />}
    </>
  );
}
