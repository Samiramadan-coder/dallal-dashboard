"use client";

import { useState } from "react";
import Image from "next/image";
import { Minus, Plus } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import { cn, humanizeRole } from "@/lib/utils";
import { dynamicMessages } from "@/lib/dynamic-messages";
import { Button } from "@/components/ui/button";
import type { AuditLogRow } from "@/types/audit-log";
import type { Country } from "@/types/countries";
import type { Permission } from "@/types/roles";
import type { Locale } from "@/types/shared";
import { diffSnapshots, type FieldDiff, type Primitive } from "./diff";
import AuditSubject from "./subject";
import { subjectName, useAuditLabels } from "./use-audit-labels";

// "2026-11-25 19:09:59" (Laravel, UTC) or ISO 8601
const DATE_TIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/;

// Snapshot fields that hold role slugs or country ids, shown by name
const ROLE_FIELDS = new Set(["role", "roles"]);
const COUNTRY_FIELDS = new Set(["country_id", "country_ids"]);

// The "view details" button in an audit row and the drawer it opens: who did
// what, when and why, and what changed field by field
export default function AuditLogDetailsDrawer({
  log,
  open,
  onOpenChange,
  permissions,
  countries,
  roleLabels,
}: {
  log: AuditLogRow;
  // Opened by the audit table (row click or its ⋯ menu)
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The signed-in admin's: whether the subject links to its page
  permissions: readonly Permission[];
  // Name the country ids and role slugs in the snapshots
  countries: Country[];
  // Role slug → label from the API; empty without roles.view
  roleLabels: Record<string, string>;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("AuditLog.details");
  const { actionLabel, fieldLabel } = useAuditLabels();
  // Role slugs come from the API
  const tRoles = dynamicMessages(useTranslations("layout.header.roles"));
  const [showUnchanged, setShowUnchanged] = useState(false);

  const fields = diffSnapshots(log.before, log.after);
  const changed = fields.filter((field) => field.changed);
  const unchanged = fields.filter((field) => !field.changed);
  const shown = showUnchanged ? fields : changed;
  const name = subjectName(log, locale);

  // Only one side: a created or deleted record shows its values plainly
  const created = log.before === null && log.after !== null;
  const deleted = log.after === null && log.before !== null;

  const formatValue = (value: unknown): string => {
    if (value === undefined || value === null || value === "") {
      return t("empty");
    }
    if (typeof value === "boolean") return value ? t("yes") : t("no");
    if (typeof value === "string" && DATE_TIME.test(value)) {
      const iso = value.replace(" ", "T");
      const date = new Date(
        /[zZ]|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : `${iso}Z`,
      );
      if (!Number.isNaN(date.getTime())) {
        return format.dateTime(date, {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    }
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  };

  // A role slug or country id named, when the field holds one: the API's
  // role label (then ours, then the slug humanized), the country's name.
  // Anything else, or an id we can't match, is formatted as is
  const named = (key: string, value: unknown): string | null => {
    if (ROLE_FIELDS.has(key) && typeof value === "string" && value) {
      return (
        roleLabels[value] ??
        (tRoles.has(value) ? tRoles(value) : humanizeRole(value))
      );
    }
    if (COUNTRY_FIELDS.has(key) && value !== null && value !== "") {
      const country = countries.find((item) => item.id === Number(value));
      if (country) return country.name[locale];
    }
    return null;
  };

  const display = (key: string, value: unknown) =>
    named(key, value) ?? formatValue(value);

  const chip = (
    key: string,
    item: Primitive,
    kind: "kept" | "added" | "removed",
  ) => (
    <li
      key={`${kind}-${String(item)}`}
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px]",
        // Raw values (permission slugs, ids) stay monospace; names don't
        named(key, item) === null && "font-mono",
        kind === "kept" && "bg-muted text-muted-foreground",
        kind === "added" && "bg-secondary/10 text-secondary",
        kind === "removed" && "bg-destructive/10 text-destructive line-through",
      )}
    >
      {kind === "added" && <Plus className="size-3" aria-label={t("added")} />}
      {kind === "removed" && (
        <Minus className="size-3" aria-label={t("removed")} />
      )}
      {display(key, item)}
    </li>
  );

  // Laid out like the details above; lists and before/after pairs take the
  // full width
  const renderField = (field: FieldDiff) => (
    <Detail
      key={field.key}
      label={fieldLabel(field.key)}
      className={cn(
        (field.kind === "list" || (field.changed && !created && !deleted)) &&
          "col-span-2",
        !field.changed && "opacity-70",
      )}
    >
      {field.kind === "list" ? (
        field.kept.length + field.added.length + field.removed.length === 0 ? (
          <span className="text-xs text-muted-foreground">{t("empty")}</span>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {field.removed.map((item) => chip(field.key, item, "removed"))}
            {field.added.map((item) => chip(field.key, item, "added"))}
            {field.kept.map((item) => chip(field.key, item, "kept"))}
          </ul>
        )
      ) : !field.changed || created || deleted ? (
        <span className="wrap-break-word">
          {display(
            field.key,
            created ? field.after : (field.before ?? field.after),
          )}
        </span>
      ) : (
        <span className="mt-1 grid grid-cols-[auto_1fr] items-baseline gap-x-2.5 gap-y-1.5">
          <span className="text-[11px] text-muted-foreground">
            {t("before")}
          </span>
          <span className="rounded-md bg-destructive/10 px-2 py-1 wrap-break-word text-destructive">
            {display(field.key, field.before)}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {t("after")}
          </span>
          <span className="rounded-md bg-secondary/10 px-2 py-1 wrap-break-word text-secondary">
            {display(field.key, field.after)}
          </span>
        </span>
      )}
    </Detail>
  );

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={(next) => {
        if (!next) setShowUnchanged(false);
        onOpenChange(next);
      }}
      title={actionLabel(log.action)}
      description={
        <span className="font-mono">
          {log.action} · #{log.id}
        </span>
      }
    >
      <DrawerDetails>
        <Detail label={t("time")}>
          {format.dateTime(new Date(log.created_at), {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </Detail>

        <Detail label={t("admin")}>
          {log.admin ? (
            <span className="flex flex-col">
              <span className="font-semibold">{log.admin.name}</span>
              <span className="text-[11px] text-muted-foreground">
                {log.admin.email}
              </span>
            </span>
          ) : (
            t("system")
          )}
        </Detail>

        <Detail label={t("subject")}>
          <span className="flex flex-col">
            <AuditSubject log={log} permissions={permissions} />
            {name && (
              <span className="text-[11px] text-muted-foreground">{name}</span>
            )}
          </span>
        </Detail>

        <Detail label={t("country")}>
          {log.country ? (
            <span className="flex items-center gap-1.5">
              <Image
                src={log.country.flag}
                alt=""
                width={20}
                height={14}
                className="h-3.5 w-5 rounded-xs object-cover"
              />
              {log.country.name[locale]}
            </span>
          ) : log.country_id !== null ? (
            // A role that can't list countries can't name it
            <span className="font-mono text-xs">#{log.country_id}</span>
          ) : (
            t("allCountries")
          )}
        </Detail>

        <Detail label={t("ip")}>
          <span className="font-mono text-xs">{log.ip ?? "—"}</span>
        </Detail>
      </DrawerDetails>

      {log.reason && (
        <Section title={t("reason")}>
          <p className="rounded-lg bg-primary/12 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            {log.reason}
          </p>
        </Section>
      )}

      <Section
        title={
          created
            ? t("createdValues")
            : deleted
              ? t("deletedValues")
              : t("changes")
        }
      >
        {fields.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noData")}</p>
        ) : (
          <>
            {changed.length === 0 && !showUnchanged && (
              <p className="text-xs text-muted-foreground">{t("noChanges")}</p>
            )}

            <DrawerDetails>{shown.map(renderField)}</DrawerDetails>

            {unchanged.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="self-start text-xs text-secondary"
                onClick={() => setShowUnchanged((value) => !value)}
              >
                {showUnchanged
                  ? t("hideUnchanged")
                  : t("showUnchanged", { count: unchanged.length })}
              </Button>
            )}
          </>
        )}
      </Section>
    </DetailsDrawer>
  );
}
