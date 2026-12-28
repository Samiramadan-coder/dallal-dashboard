"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ListIcon, UserCheckIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import type { Pagination } from "@/types/shared";
import type { FlaggedSeller } from "@/types/sell-requests";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { DateCell } from "@/components/subscriptions/cells";
import UserActionDialog, {
  USER_ACTION_ICONS,
} from "@/components/users/user-action-dialog";
import { Flags } from "./cells";
import { SellRequestsStatusTabs, useSellRequestsParams } from "./filters";
import Dash from "@/components/reusable/dash";

// The people whose requests look like a merchant's (frequent seller, new
// pieces), with a way to ask them to open a store
export default function FlaggedSellers({
  sellers,
  meta,
  filtered,
  toolbar,
  canConvert,
}: {
  sellers: FlaggedSeller[];
  meta: Pagination;
  filtered: boolean;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // users.edit
  canConvert: boolean;
}) {
  const t = useTranslations("SellRequests.flaggedSellers");
  const tUsers = useTranslations("Users");
  const format = useFormatter();
  const [, setParams] = useSellRequestsParams();
  const [converting, setConverting] = useState<{ id: number; name: string }>();

  const columns = useMemo<ColumnDef<FlaggedSeller>[]>(
    () => [
      {
        id: "seller",
        header: t("seller"),
        enableHiding: false,
        meta: { className: "min-w-48" },
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground">
              {row.original.user.name}{" "}
              <span className="font-normal text-muted-foreground">
                #{row.original.user.id}
              </span>
            </span>
            <span className="text-[11px] text-muted-foreground">
              {row.original.user.account_level_label ??
                row.original.user.account_level}
            </span>
          </span>
        ),
      },
      {
        id: "flags",
        header: t("flags"),
        cell: ({ row }) => (
          <span className="flex flex-wrap items-center gap-1">
            <Flags flags={row.original.flags} />
            {row.original.user.merchant_required && (
              <StatusBadge status="submitted" label={t("asked")} />
            )}
          </span>
        ),
      },
      {
        id: "count",
        header: t("requests30"),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {format.number(row.original.requests_30_days)}
          </span>
        ),
      },
      {
        id: "last",
        header: t("lastRequest"),
        cell: ({ row }) =>
          row.original.last_request ? (
            <span className="flex flex-col gap-0.5">
              <DateCell value={row.original.last_request.created_at} />
              <span className="text-[11px] text-muted-foreground">
                #{row.original.last_request.id} ·{" "}
                {row.original.last_request.status_label}
              </span>
            </span>
          ) : (
            <Dash />
          ),
      },
    ],
    [t, format],
  );

  const rowActions = useMemo<DataTableRowAction<FlaggedSeller>[]>(() => {
    const actions: DataTableRowAction<FlaggedSeller>[] = [
      {
        label: t("viewRequests"),
        icon: ListIcon,
        onSelect: (row) =>
          // Their whole history, not only what waits for review
          void setParams({
            status: "all",
            user: row.user.id,
            flag: null,
            ...RESET_PAGE,
          }),
      },
    ];
    if (canConvert) {
      actions.push({
        label: tUsers("convert.button"),
        icon: USER_ACTION_ICONS.convert,
        separatorBefore: true,
        // Already asked: the API would answer 422 already_asked
        hidden: (row) => row.user.merchant_required,
        onSelect: (row) =>
          setConverting({
            id: row.user.id,
            name: row.user.public_name ?? row.user.name,
          }),
      });
    }
    return actions;
  }, [canConvert, setParams, t, tUsers]);

  return (
    <>
      <DataTable
        data={sellers}
        meta={meta}
        columns={columns}
        getRowId={(row) => String(row.user.id)}
        tabs={<SellRequestsStatusTabs />}
        toolbar={toolbar}
        rowActions={rowActions}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={UserCheckIcon} title={t("empty")} />
          )
        }
      />

      {canConvert && (
        <UserActionDialog
          action={converting ? "convert" : undefined}
          user={converting}
          onOpenChange={(next) => !next && setConverting(undefined)}
        />
      )}
    </>
  );
}
