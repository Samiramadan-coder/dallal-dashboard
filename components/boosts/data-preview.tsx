"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { BanIcon, ExternalLinkIcon, ZapIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useRouter } from "@/i18n/navigation";
import { stopBoost } from "@/lib/actions/boosts";
import type { BoostRow } from "@/types/boosts";
import type { Pagination } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell } from "@/components/subscriptions/cells";
import { BoostsSearch, BoostsTabs } from "./filters";
import GiveBoostDialog from "./give-boost-dialog";

export default function DataPreview({
  boosts,
  meta,
  filtered,
  toolbar,
  canEdit,
}: {
  boosts: BoostRow[];
  meta: Pagination;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // subscriptions.edit: give and stop boosts
  canEdit: boolean;
}) {
  const t = useTranslations("Boosts");
  const tCommon = useTranslations("Common");
  const router = useRouter();
  const [stopping, setStopping] = useState<BoostRow>();

  const columns = useMemo<ColumnDef<BoostRow>[]>(
    () => [
      {
        id: "listing",
        header: t("table.listing"),
        enableHiding: false,
        meta: { className: "min-w-52 max-w-72" },
        cell: ({ row }) => (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate font-semibold text-foreground">
              {row.original.listing?.title ?? "—"}
            </span>
            {row.original.listing && (
              <span className="text-[11px] text-muted-foreground">
                #{row.original.listing.id}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "owner",
        header: t("table.owner"),
        cell: ({ row }) => {
          const { store, user } = row.original;
          return (
            <span className="flex flex-col gap-0.5">
              <span className="text-foreground">
                {store?.name ?? user?.name ?? "—"}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {store ? t("table.store") : t("table.person")}
                {` · #${store?.id ?? user?.id ?? "—"}`}
              </span>
            </span>
          );
        },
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
        id: "type",
        header: t("table.type"),
        cell: ({ row }) => row.original.type_label,
      },
      {
        id: "pay",
        header: t("table.pay"),
        cell: ({ row }) => {
          const { pay_with_label, total, credits_used } = row.original;
          return (
            <span className="flex flex-col gap-0.5">
              <span className="text-foreground">{pay_with_label}</span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {total
                  ? total.formatted
                  : credits_used > 0
                    ? t("table.creditsUsed", { count: credits_used })
                    : "—"}
              </span>
            </span>
          );
        },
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
        id: "starts",
        header: t("table.starts"),
        cell: ({ row }) => <DateCell value={row.original.starts_at} />,
      },
      {
        id: "ends",
        header: t("table.ends"),
        cell: ({ row }) => <DateCell value={row.original.ends_at} />,
      },
    ],
    [t],
  );

  const rowActions: DataTableRowAction<BoostRow>[] = [
    {
      label: t("openListing"),
      icon: ExternalLinkIcon,
      hidden: (row) => !row.listing,
      onSelect: ({ listing }) =>
        listing &&
        router.push(
          `/listings?status=${listing.status}&q=${encodeURIComponent(listing.title)}`,
        ),
    },
    {
      label: t("stop.button"),
      icon: BanIcon,
      variant: "destructive",
      hidden: (row) => !canEdit || !row.cancellable,
      onSelect: (row) => setStopping(row),
    },
  ];

  async function stop(reason: string) {
    if (!stopping) return;
    const result = await stopBoost(stopping.id, reason);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("stop.success"));
  }

  return (
    <>
      <DataTable
        data={boosts}
        meta={meta}
        // The API's page size is fixed
        pageSizeOptions={[meta.per_page]}
        columns={columns}
        getRowId={(row) => String(row.id)}
        search={<BoostsSearch />}
        tabs={<BoostsTabs />}
        toolbar={toolbar}
        buttons={canEdit ? <GiveBoostDialog /> : undefined}
        rowActions={rowActions}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={ZapIcon} title={t("empty")} />
          )
        }
      />

      <ConfirmDialog
        open={stopping !== undefined}
        onOpenChange={(next) => !next && setStopping(undefined)}
        tone="destructive"
        icon={BanIcon}
        title={t("stop.title")}
        description={t("stop.description", {
          name: stopping?.listing?.title ?? "",
        })}
        confirmLabel={t("stop.button")}
        reasonMin={3}
        onConfirm={stop}
      />
    </>
  );
}
