"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { BanIcon, BellIcon, EyeIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { cancelBroadcast } from "@/lib/actions/notifications";
import type { BroadcastRow } from "@/types/notifications";
import type { Locale, Pagination } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell } from "@/components/subscriptions/cells";
import BroadcastDrawer from "./broadcast-drawer";
import { NotificationsTabs } from "./filters";

export default function MessagesTable({
  broadcasts,
  meta,
  filtered,
  toolbar,
  compose,
  canSend,
}: {
  broadcasts: BroadcastRow[];
  meta: Pagination;
  filtered: boolean;
  toolbar: ReactNode;
  // The "New message" button, with notifications.send
  compose?: ReactNode;
  // notifications.send
  canSend: boolean;
}) {
  const t = useTranslations("Notifications");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const [viewing, setViewing] = useState<BroadcastRow>();
  const [cancelling, setCancelling] = useState<BroadcastRow>();

  const columns = useMemo<ColumnDef<BroadcastRow>[]>(
    () => [
      {
        id: "message",
        header: t("table.message"),
        enableHiding: false,
        meta: { className: "min-w-52 max-w-80" },
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate font-semibold text-foreground">
              {row.original.title[locale]}
            </span>
            <span className="truncate text-[11px] text-muted-foreground">
              {row.original.body[locale]}
            </span>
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
        id: "audience",
        header: t("table.audience"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="text-foreground">
              {row.original.segment_label}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {row.original.level_label ?? row.original.plan}
            </span>
          </span>
        ),
      },
      {
        id: "channels",
        header: t("table.channels"),
        cell: ({ row }) =>
          row.original.channels.map((channel) => channel.label).join(" · "),
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.status}
            label={row.original.status_label}
          />
        ),
      },
      {
        id: "when",
        header: t("table.when"),
        cell: ({ row }) => {
          // The country's clock, as typed when it was scheduled
          const { scheduled_local, created_at, timezone } = row.original;
          return (
            <span className="flex flex-col gap-0.5">
              <span className="text-foreground tabular-nums" dir="ltr">
                {scheduled_local ??
                  format.dateTime(new Date(created_at), {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
              </span>
              {scheduled_local && (
                <span className="text-[11px] text-muted-foreground">
                  {timezone}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "reach",
        header: t("table.reach"),
        cell: ({ row }) => {
          const recipients = row.original.stats?.recipients;
          return typeof recipients === "number" ? (
            <span className="tabular-nums">{format.number(recipients)}</span>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        },
      },
    ],
    [t, format, locale],
  );

  const rowActions: DataTableRowAction<BroadcastRow>[] = [
    { label: t("details.open"), icon: EyeIcon, onSelect: setViewing },
    {
      label: t("cancel.button"),
      icon: BanIcon,
      variant: "destructive",
      hidden: (row) => !canSend || row.status !== "scheduled",
      onSelect: setCancelling,
    },
  ];

  async function cancel() {
    if (!cancelling) return;
    const result = await cancelBroadcast(cancelling.id);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("cancel.success"));
  }

  return (
    <>
      <DataTable
        data={broadcasts}
        meta={meta}
        pageSizeOptions={[meta.per_page]}
        columns={columns}
        getRowId={(row) => String(row.id)}
        tabs={<NotificationsTabs />}
        toolbar={toolbar}
        buttons={compose}
        rowActions={rowActions}
        onRowClick={setViewing}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={BellIcon} title={t("empty")} />
          )
        }
      />

      <BroadcastDrawer
        broadcast={viewing}
        onOpenChange={(next) => !next && setViewing(undefined)}
      />

      <ConfirmDialog
        open={cancelling !== undefined}
        onOpenChange={(next) => !next && setCancelling(undefined)}
        tone="destructive"
        icon={BanIcon}
        requireReason={false}
        title={t("cancel.title")}
        description={t("cancel.description", {
          name: cancelling?.title[locale] ?? "",
        })}
        confirmLabel={t("cancel.button")}
        onConfirm={cancel}
      />
    </>
  );
}
