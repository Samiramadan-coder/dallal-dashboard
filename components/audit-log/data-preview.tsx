"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { EyeIcon, ScrollTextIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { AuditLogRow } from "@/types/audit-log";
import type { Country } from "@/types/countries";
import type { Permission } from "@/types/roles";
import type { Locale, Pagination } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import { AuditAdmin, AuditCountry, LOG_TIME } from "./cells";
import AuditLogDetailsDrawer from "./details-drawer";
import AuditSubject from "./subject";
import { subjectName, useAuditLabels } from "./use-audit-labels";

export default function DataPreview({
  logs,
  meta,
  filtered,
  toolbar,
  permissions,
  countries,
  roleLabels,
}: {
  logs: AuditLogRow[];
  meta: Pagination;
  // Some filter is on: the empty state says nothing matched
  filtered: boolean;
  // The filters (built on the server, which knows the admin's permissions)
  toolbar: React.ReactNode;
  // The signed-in admin's: which subjects link to their page
  permissions: Permission[];
  // Name the country ids and role slugs in the drawer's snapshots
  countries: Country[];
  roleLabels: Record<string, string>;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("AuditLog");
  const tCommon = useTranslations("Common");
  const { actionLabel } = useAuditLabels();
  const exportQuery = useSearchParams().toString();

  // Kept after closing, so the drawer can animate out with its content
  const [viewing, setViewing] = useState<AuditLogRow>();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const columns = useMemo<ColumnDef<AuditLogRow>[]>(
    () => [
      {
        accessorKey: "created_at",
        header: t("table.when"),
        // Newest first is the API's default; this flips it
        enableSorting: true,
        enableHiding: false,
        cell: ({ row }) => (
          <time
            dateTime={row.original.created_at}
            className="text-muted-foreground tabular-nums"
          >
            {format.dateTime(new Date(row.original.created_at), LOG_TIME)}
          </time>
        ),
      },
      {
        id: "admin",
        header: t("table.admin"),
        meta: { className: "min-w-40 max-w-60" },
        cell: ({ row }) => <AuditAdmin admin={row.original.admin} />,
      },
      {
        accessorKey: "action",
        header: t("table.action"),
        meta: { className: "min-w-48 max-w-80 whitespace-normal" },
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="font-medium text-foreground">
              {actionLabel(row.original.action)}
            </span>
            {row.original.reason && (
              <span className="line-clamp-2 text-[11px] text-muted-foreground">
                {row.original.reason}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "target",
        header: t("table.target"),
        meta: { className: "max-w-60" },
        cell: ({ row }) => {
          const log = row.original;
          const name = subjectName(log, locale);
          return (
            <span className="flex min-w-0 flex-col gap-0.5">
              <AuditSubject log={log} permissions={permissions} />
              {name && (
                <span className="truncate text-[11px] text-muted-foreground">
                  {name}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "country",
        header: t("table.country"),
        cell: ({ row }) => <AuditCountry log={row.original} />,
      },
      {
        accessorKey: "ip",
        header: t("table.ip"),
        cell: ({ row }) => (
          <span dir="ltr" className="font-mono text-xs text-muted-foreground">
            {row.original.ip ?? "—"}
          </span>
        ),
      },
    ],
    [t, format, locale, actionLabel, permissions],
  );

  // Row click and the ⋯ menu's "View details". Only calls state setters,
  // so it's stable for the memoized row actions
  const open = useCallback((log: AuditLogRow) => {
    setViewing(log);
    setDrawerOpen(true);
  }, []);

  const rowActions = useMemo<DataTableRowAction<AuditLogRow>[]>(
    () => [{ label: tCommon("drawer.open"), icon: EyeIcon, onSelect: open }],
    [tCommon, open],
  );

  // Step through this page's entries without closing the drawer. The rows
  // are newest first unless sorted otherwise; either way "next" is the row
  // below
  const index = viewing ? logs.findIndex((log) => log.id === viewing.id) : -1;
  const previous = index > 0 ? logs[index - 1] : undefined;
  const next = index >= 0 && index < logs.length - 1 ? logs[index + 1] : undefined;

  return (
    <>
      <DataTable
        data={logs}
        meta={meta}
        columns={columns}
        getRowId={(log) => String(log.id)}
        toolbar={toolbar}
        // The same filters and sort as the table; the route drops the page
        exportUrl={`/api/audit-logs/export${exportQuery ? `?${exportQuery}` : ""}`}
        rowActions={rowActions}
        onRowClick={open}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" title={t("emptyFiltered")} />
          ) : (
            <EmptyState icon={ScrollTextIcon} title={t("empty")} />
          )
        }
      />

      {viewing && (
        <AuditLogDetailsDrawer
          log={viewing}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          onPrevious={previous && (() => setViewing(previous))}
          onNext={next && (() => setViewing(next))}
          permissions={permissions}
          countries={countries}
          roleLabels={roleLabels}
        />
      )}
    </>
  );
}
