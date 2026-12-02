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
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import DateRangeFilter from "@/components/common/data-table/date-range-filter";
import {
  AUDIT_ACTIONS,
  isAuditSubject,
  isSubjectAction,
} from "@/constants/audit-log";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { AuditLogAdminOption } from "@/types/audit-log";
import { CLEAR_FILTERS, RESET_PAGE, hasAuditLogFilters } from "./search-params";
import { useAuditLabels } from "./use-audit-labels";
import { useAuditLogFilters } from "./use-audit-log-filters";

// Radix Select can't hold an empty value; this one stands for "no filter"
const ALL = "all";

const SUBJECTS = Object.keys(AUDIT_ACTIONS) as (keyof typeof AUDIT_ACTIONS)[];

const TRIGGER = "h-8 bg-card text-xs";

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
  const { actionLabel, subjectLabel } = useAuditLabels();
  const [filters, setParams, pending] = useAuditLogFilters();

  const fromSelect = (value: string) => (value === ALL ? null : value);
  const idFromSelect = (value: string) =>
    value === ALL ? null : Number(value);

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

  // The labels are SelectValue's children so the server HTML already shows
  // the choice (Radix fills an empty SelectValue only after hydration), and
  // a value from a link that isn't in the list still reads right
  const adminName =
    filters.admin_id !== undefined
      ? (admins?.find((admin) => admin.id === filters.admin_id)?.name ??
        `#${filters.admin_id}`)
      : t("allAdmins");
  const countryName =
    filters.country_id !== undefined
      ? (countries.find((country) => country.id === filters.country_id)?.name[
          locale
        ] ?? `#${filters.country_id}`)
      : t("allCountries");

  return (
    <>
      {admins && (
        <Select
          value={filters.admin_id?.toString() ?? ALL}
          onValueChange={(v) =>
            void setParams({ admin_id: idFromSelect(v), ...RESET_PAGE })
          }
        >
          <SelectTrigger aria-label={t("admin")} className={`${TRIGGER} w-40`}>
            <SelectValue>{adminName}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allAdmins")}</SelectItem>
            {admins.map((admin) => (
              <SelectItem key={admin.id} value={admin.id.toString()}>
                {admin.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select
        value={filters.subject_type ?? ALL}
        onValueChange={(v) => {
          const next = fromSelect(v);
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
      >
        <SelectTrigger aria-label={t("subject")} className={`${TRIGGER} w-44`}>
          <SelectValue>
            {filters.subject_type
              ? subjectLabel(filters.subject_type)
              : t("allSubjects")}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allSubjects")}</SelectItem>
          {SUBJECTS.map((type) => (
            <SelectItem key={type} value={type}>
              {subjectLabel(type)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.action ?? ALL}
        onValueChange={(v) =>
          void setParams({ action: fromSelect(v), ...RESET_PAGE })
        }
      >
        <SelectTrigger aria-label={t("action")} className={`${TRIGGER} w-48`}>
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
        <Select
          value={filters.country_id?.toString() ?? ALL}
          onValueChange={(v) =>
            void setParams({ country_id: idFromSelect(v), ...RESET_PAGE })
          }
        >
          <SelectTrigger
            aria-label={t("country")}
            className={`${TRIGGER} w-40`}
          >
            <SelectValue>{countryName}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allCountries")}</SelectItem>
            {countries.map((country) => (
              <SelectItem key={country.id} value={country.id.toString()}>
                {country.name[locale]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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

      {/* The server is rendering the new filters */}
      {pending && (
        <Spinner
          aria-label={t("loading")}
          className="size-3.5 text-muted-foreground"
        />
      )}
    </>
  );
}
