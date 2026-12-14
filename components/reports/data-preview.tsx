"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import {
  EyeIcon,
  FlagIcon,
  GavelIcon,
  UserCheckIcon,
  UserSearchIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { assignReport } from "@/lib/actions/reports";
import type { AuditLogAdminOption } from "@/types/audit-log";
import type { Report, ReportRow } from "@/types/reports";
import type { Pagination } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell } from "@/components/subscriptions/cells";
import { WaitingTime } from "@/components/listings/cells";
import AssignReportDialog from "./assign-dialog";
import {
  ConfirmedCount,
  isResolved,
  ReportStatusBadge,
  targetText,
} from "./cells";
import ReportDetailsDrawer from "./details-drawer";
import { ReportsStatusTabs, useReportsParams } from "./filters";
import ResolveReportDialog from "./resolve-dialog";
import { RESET_PAGE, type ReportStatusTab } from "./search-params";

export default function DataPreview({
  reports,
  meta,
  status,
  filtered,
  toolbar,
  canHandle,
  adminId,
  assignees,
}: {
  reports: ReportRow[];
  meta: Pagination;
  // The open tab: the queues show how long a report has waited
  status: ReportStatusTab;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // reports.handle: Assign / Resolve
  canHandle: boolean;
  // The signed-in admin
  adminId: number;
  assignees: AuditLogAdminOption[];
}) {
  const t = useTranslations("Reports");
  const tCommon = useTranslations("Common");
  const [, setParams] = useReportsParams();

  // Kept after closing, so the drawer can animate out with its content
  const [viewing, setViewing] = useState<ReportRow>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Bumped after an action: the open drawer reloads
  const [version, setVersion] = useState(0);
  const [assigning, setAssigning] = useState<Report>();
  const [resolving, setResolving] = useState<Report>();

  const open = (report: ReportRow) => {
    setViewing(report);
    setDrawerOpen(true);
  };

  const reload = () => setVersion((n) => n + 1);

  const queue = status === "open" || status === "in_review";
  const closed = status === "confirmed" || status === "dismissed";

  const columns = useMemo<ColumnDef<ReportRow>[]>(() => {
    const list: ColumnDef<ReportRow>[] = [
      {
        id: "target",
        header: t("table.target"),
        enableHiding: false,
        meta: { className: "min-w-52 max-w-72" },
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate font-semibold text-foreground">
              {targetText(row.original)}
            </span>
            <span className="text-[11px] text-muted-foreground">
              #{row.original.id} · {row.original.target.type_label}
              {(row.original.target.removed ||
                row.original.listing_removed) && (
                <span className="text-destructive"> · {t("removed")}</span>
              )}
            </span>
          </span>
        ),
      },
      {
        id: "account",
        header: t("table.account"),
        cell: ({ row }) => {
          const account = row.original.target_user;
          if (!account) {
            return <span className="text-muted-foreground">—</span>;
          }
          return (
            <span className="flex flex-col items-start gap-0.5">
              <span className="text-foreground">{account.name}</span>
              <StatusBadge
                status={account.status}
                label={account.status_label}
              />
              <ConfirmedCount count={account.confirmed_reports} />
            </span>
          );
        },
      },
      {
        id: "reason",
        header: t("table.reason"),
        meta: { className: "min-w-44 max-w-64" },
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-foreground">{row.original.reason_label}</span>
            {row.original.text && (
              <span className="truncate text-[11px] text-muted-foreground">
                {row.original.text}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "country",
        header: t("table.country"),
        cell: ({ row }) => (
          <CountryCell
            country={row.original.countryInfo}
            code={row.original.country}
          />
        ),
      },
      {
        id: "reporter",
        header: t("table.reporter"),
        cell: ({ row }) =>
          row.original.reporter?.name ?? (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => <ReportStatusBadge report={row.original} />,
      },
      {
        id: "assigned",
        header: t("table.assigned"),
        cell: ({ row }) =>
          row.original.assigned_to?.name ?? (
            <span className="text-muted-foreground">{t("unassigned")}</span>
          ),
      },
    ];

    list.push(
      queue
        ? {
            id: "waiting",
            header: t("table.waiting"),
            cell: ({ row }) => <WaitingTime since={row.original.created_at} />,
          }
        : {
            id: "date",
            header: closed ? t("table.resolved") : t("table.received"),
            cell: ({ row }) => (
              <DateCell
                value={
                  closed ? row.original.resolved_at : row.original.created_at
                }
              />
            ),
          },
    );

    return list;
  }, [t, queue, closed]);

  const rowActions = useMemo<DataTableRowAction<ReportRow>[]>(() => {
    // One click, no dialog: a report taken by mistake can be assigned on
    async function take(report: ReportRow) {
      const result = await assignReport(report.id);
      if (!result.ok) {
        toast.error(result.message || tCommon("ErrorOccurred"));
        return;
      }
      toast.success(result.data.message || t("assign.success"));
      setVersion((n) => n + 1);
    }

    const actions: DataTableRowAction<ReportRow>[] = [
      {
        label: tCommon("drawer.open"),
        icon: EyeIcon,
        onSelect: (report) => {
          setViewing(report);
          setDrawerOpen(true);
        },
      },
      {
        label: t("accountReports"),
        icon: UserSearchIcon,
        hidden: (row) => !row.target_user,
        onSelect: (report) =>
          // Their whole history, not only the open ones
          void setParams({
            user: report.target_user?.id ?? null,
            status: "all",
            ...RESET_PAGE,
          }),
      },
    ];
    if (canHandle) {
      actions.push(
        {
          label: t("assign.buttonMine"),
          icon: UserCheckIcon,
          separatorBefore: true,
          hidden: (row) => isResolved(row) || row.assigned_to?.id === adminId,
          onSelect: (report) => void take(report),
        },
        {
          label: t("resolve.button"),
          icon: GavelIcon,
          hidden: isResolved,
          onSelect: setResolving,
        },
      );
    }
    return actions;
  }, [canHandle, adminId, setParams, t, tCommon]);

  return (
    <>
      <DataTable
        data={reports}
        meta={meta}
        columns={columns}
        getRowId={(report) => String(report.id)}
        header={<ReportsStatusTabs />}
        toolbar={toolbar}
        rowActions={rowActions}
        onRowClick={open}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState
              icon={FlagIcon}
              title={queue ? t("emptyQueue") : t("empty")}
            />
          )
        }
      />

      {viewing && (
        <ReportDetailsDrawer
          key={viewing.id}
          item={viewing}
          version={version}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          canHandle={canHandle}
          onAssign={setAssigning}
          onResolve={setResolving}
        />
      )}

      <AssignReportDialog
        report={assigning}
        adminId={adminId}
        assignees={assignees}
        onOpenChange={(next) => !next && setAssigning(undefined)}
        onDone={reload}
      />

      <ResolveReportDialog
        report={resolving}
        onOpenChange={(next) => !next && setResolving(undefined)}
        onDone={reload}
      />
    </>
  );
}
