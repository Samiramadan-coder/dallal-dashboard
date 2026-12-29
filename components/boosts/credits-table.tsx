"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { PlusIcon, ZapIcon } from "lucide-react";
import {
  useFormatter,
  useLocale,
  useTranslations,
  type Locale,
} from "next-intl";

import type { StoreCreditsRow } from "@/types/boosts";
import type { Pagination } from "@/types/shared";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell } from "@/components/subscriptions/cells";
import { BoostsSearch, BoostsTabs } from "./filters";
import GiveCreditsDialog from "./give-credits-dialog";

export default function CreditsTable({
  rows,
  meta,
  filtered,
  toolbar,
  planNames,
  canEdit,
}: {
  rows: StoreCreditsRow[];
  meta: Pagination;
  filtered: boolean;
  toolbar: ReactNode;
  // By plan key
  planNames: Record<string, Record<Locale, string>>;
  // subscriptions.edit
  canEdit: boolean;
}) {
  const t = useTranslations("Boosts");
  const format = useFormatter();
  const locale = useLocale();
  const [granting, setGranting] = useState<StoreCreditsRow>();

  const columns = useMemo<ColumnDef<StoreCreditsRow>[]>(() => {
    const balance = (
      kind: "boost" | "featured",
    ): ColumnDef<StoreCreditsRow> => ({
      id: kind,
      header: t(`credits.${kind}`),
      cell: ({ row }) => {
        const value = row.original[kind];
        return (
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground tabular-nums">
              {t("credits.left", { count: format.number(value.balance) })}
            </span>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {t("credits.breakdown", {
                monthly: value.monthly,
                added: value.added_by_admin,
                used: value.used,
              })}
            </span>
          </span>
        );
      },
    });

    return [
      {
        id: "store",
        header: t("table.store"),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground">
              {row.original.store.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              #{row.original.store.id}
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
        id: "plan",
        header: t("table.plan"),
        cell: ({ row }) => (
          <span className="flex flex-col items-start gap-0.5">
            <span className="text-foreground">
              {planNames[row.original.plan]?.[locale] ?? row.original.plan}
            </span>
            <StatusBadge
              status={row.original.subscription_status}
              label={row.original.subscription_status_label}
            />
          </span>
        ),
      },
      balance("boost"),
      balance("featured"),
    ];
  }, [t, format, planNames, locale]);

  const rowActions: DataTableRowAction<StoreCreditsRow>[] = [
    {
      label: t("grant.button"),
      icon: PlusIcon,
      hidden: () => !canEdit,
      onSelect: (row) => setGranting(row),
    },
  ];

  return (
    <>
      <DataTable
        data={rows}
        meta={meta}
        pageSizeOptions={[meta.per_page]}
        columns={columns}
        getRowId={(row) => String(row.store.id)}
        search={<BoostsSearch />}
        tabs={<BoostsTabs />}
        toolbar={toolbar}
        rowActions={rowActions}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={ZapIcon} title={t("credits.empty")} />
          )
        }
      />

      {granting && (
        <GiveCreditsDialog
          key={granting.store.id}
          row={granting}
          open
          onOpenChange={(next) => !next && setGranting(undefined)}
        />
      )}
    </>
  );
}
