"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import Image from "next/image";
import { useQueryStates } from "nuqs";
import type { ColumnDef } from "@tanstack/react-table";
import { CircleStopIcon, ScrollTextIcon } from "lucide-react";
import { useFormatter, useLocale, useNow, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import type { AuditLogRow } from "@/types/audit-log";
import type { Locale, Pagination } from "@/types/shared";
import {
  PRICE_LOG_SUBJECTS,
  type ManualPriceLog,
  type PriceLogView,
} from "@/types/metal-prices";
import DataTable from "@/components/common/data-table/data-table";
import FilterTabs from "@/components/common/data-table/filter-tabs";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { endManualPrice } from "@/lib/actions/metal-prices";
import { priceLogSearchParams } from "./search-params";

// The audit action a new manual price is logged under; any other action on
// the same override (its id is the subject_id) means it was ended
const OVERRIDDEN = "metal_price.overridden";

type Props =
  | {
      view: "overrides";
      logs: ManualPriceLog[];
      meta: Pagination;
      // metal_prices.edit: shows "End manual price"
      canEnd: boolean;
    }
  | { view: "reviews"; logs: AuditLogRow[]; meta: Pagination };

// Manual prices and held-price decisions, from the audit log. Server mode:
// one page at a time, the view and page live in the URL
export default function DataPreview(props: Props) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const router = useRouter();
  const t = useTranslations("MetalPrices.historyLogs");
  const tCommon = useTranslations("Common");
  const [ending, setEnding] = useState<ManualPriceLog>();

  const [, startTransition] = useTransition();
  const [, setParams] = useQueryStates(priceLogSearchParams, {
    shallow: false,
    startTransition,
  });

  // The columns every entry has: when, who, where
  const common = useMemo<ColumnDef<AuditLogRow>[]>(
    () => [
      {
        accessorKey: "created_at",
        header: t("table.when"),
        enableHiding: false,
        cell: ({ row }) => (
          <span className="tabular-nums">
            {format.dateTime(new Date(row.original.created_at), {
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        ),
      },
      {
        id: "admin",
        header: t("table.admin"),
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.original.admin?.name ?? "—"}
          </span>
        ),
      },
      {
        id: "country",
        header: t("table.country"),
        cell: ({ row }) =>
          row.original.country ? (
            <span className="flex items-center gap-1.5">
              <Image
                src={row.original.country.flag}
                alt=""
                width={20}
                height={14}
                className="h-3.5 w-5 rounded-xs object-cover"
              />
              {row.original.country.name[locale]}
            </span>
          ) : (
            "—"
          ),
      },
    ],
    [t, format, locale],
  );

  const reasonColumn = useMemo<ColumnDef<AuditLogRow>>(
    () => ({
      accessorKey: "reason",
      header: t("table.reason"),
      meta: { className: "min-w-48 max-w-80 whitespace-normal" },
      cell: ({ row }) =>
        row.original.reason ?? <span className="text-muted-foreground">—</span>,
    }),
    [t],
  );

  // Overrides ended early, as far as this page shows
  const endedIds = useMemo(
    () =>
      new Set(
        props.logs
          .filter((log) => log.action !== OVERRIDDEN && log.subject_id !== null)
          .map((log) => log.subject_id),
      ),
    [props.logs],
  );

  const overrideColumns = useMemo<ColumnDef<ManualPriceLog>[]>(() => {
    const money = (amount: number | null, currency?: string) =>
      amount === null
        ? "—"
        : currency
          ? format.number(amount, { style: "currency", currency })
          : format.number(amount);

    return [
      ...(common as ColumnDef<ManualPriceLog>[]),
      {
        id: "price",
        header: t("table.price"),
        meta: { className: "tabular-nums", tip: t("table.priceTip") },
        cell: ({ row }) => {
          const { price, previousPrice, country } = row.original;
          return (
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold text-foreground">
                {money(price, country?.currency)}
              </span>
              {previousPrice !== null && (
                <span className="text-[11px] text-muted-foreground">
                  {t("previous", {
                    price: money(previousPrice, country?.currency),
                  })}
                </span>
              )}
            </span>
          );
        },
      },
      reasonColumn as ColumnDef<ManualPriceLog>,
      {
        id: "expires",
        header: t("table.expires"),
        cell: ({ row }) => {
          const { expiresAt, action, subject_id } = row.original;
          if (action !== OVERRIDDEN || endedIds.has(subject_id)) {
            return <StatusBadge status="superseded" label={t("ended")} />;
          }
          if (!expiresAt) return t("noExpiry");

          const expired = new Date(expiresAt).getTime() <= now.getTime();
          return (
            <span className="flex flex-col items-start gap-1">
              <span className="tabular-nums">
                {format.dateTime(new Date(expiresAt), {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <StatusBadge
                status={expired ? "superseded" : "active"}
                label={expired ? t("expired") : t("active")}
              />
            </span>
          );
        },
      },
    ];
  }, [common, reasonColumn, t, format, now, endedIds]);

  const reviewColumns = useMemo<ColumnDef<AuditLogRow>[]>(
    () => [
      ...common,
      {
        accessorKey: "action",
        header: t("table.decision"),
        cell: ({ row }) => {
          const { action } = row.original;
          if (action === "metal_price.confirmed") {
            return <StatusBadge status="published" label={t("confirmed")} />;
          }
          if (action === "metal_price.rejected") {
            return <StatusBadge status="rejected" label={t("rejected")} />;
          }
          // An action the dashboard doesn't know yet: the API's own name
          return <StatusBadge status={action} />;
        },
      },
      reasonColumn,
    ],
    [common, reasonColumn, t],
  );

  // The full entry (with its before / after snapshot) on the audit log page
  const rowActions = useMemo<DataTableRowAction<AuditLogRow>[]>(
    () => [
      {
        label: t("openInAuditLog"),
        icon: ScrollTextIcon,
        onSelect: (log) =>
          router.push({
            pathname: "/audit-log",
            query: {
              subject_type: log.subject_type,
              ...(log.subject_id !== null && { subject_id: log.subject_id }),
            },
          }),
      },
    ],
    [t, router],
  );

  const canEnd = props.view === "overrides" && props.canEnd;

  // A manual price still in force can be ended early
  const overrideActions = useMemo<DataTableRowAction<ManualPriceLog>[]>(
    () => [
      ...(rowActions as DataTableRowAction<ManualPriceLog>[]),
      ...(canEnd
        ? [
            {
              label: t("end.action"),
              icon: CircleStopIcon,
              variant: "destructive" as const,
              separatorBefore: true,
              onSelect: setEnding,
              hidden: (log: ManualPriceLog) =>
                log.action !== OVERRIDDEN ||
                log.subject_id === null ||
                endedIds.has(log.subject_id) ||
                (log.expiresAt !== null &&
                  new Date(log.expiresAt).getTime() <= now.getTime()),
            },
          ]
        : []),
    ],
    [rowActions, canEnd, t, endedIds, now],
  );

  async function end(reason: string) {
    if (!ending || ending.subject_id === null) return false;
    const result = await endManualPrice(Number(ending.subject_id), reason);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }

    toast.success(result.data.message || t("end.success"));
  }

  const header = (
    <FilterTabs<PriceLogView>
      value={props.view}
      onValueChange={(view) => setParams({ view, page: null })}
      tabs={[
        { value: "overrides", label: t("views.overrides") },
        { value: "reviews", label: t("views.reviews") },
      ]}
    />
  );

  const emptyState = (
    <EmptyState icon={ScrollTextIcon} title={t(`empty.${props.view}`)} />
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted-foreground">{t(`note.${props.view}`)}</p>

      {props.view === "overrides" ? (
        <DataTable
          // A new view is a new table: no column or sort state carried over
          key={PRICE_LOG_SUBJECTS.overrides}
          data={props.logs}
          meta={props.meta}
          columns={overrideColumns}
          getRowId={(log) => String(log.id)}
          header={header}
          rowActions={overrideActions}
          emptyState={emptyState}
        />
      ) : (
        <DataTable
          key={PRICE_LOG_SUBJECTS.reviews}
          data={props.logs}
          meta={props.meta}
          columns={reviewColumns}
          getRowId={(log) => String(log.id)}
          header={header}
          rowActions={rowActions}
          emptyState={emptyState}
        />
      )}

      <ConfirmDialog
        open={ending !== undefined}
        onOpenChange={(open) => !open && setEnding(undefined)}
        tone="destructive"
        icon={CircleStopIcon}
        title={t("end.title")}
        description={t("end.description", {
          country: ending?.country?.name[locale] ?? "—",
        })}
        confirmLabel={t("end.confirm")}
        onConfirm={end}
      />
    </div>
  );
}
