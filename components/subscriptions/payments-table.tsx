"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import { FileTextIcon, ReceiptIcon, Undo2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import { refundPayment } from "@/lib/actions/subscriptions";
import { dynamicMessages } from "@/lib/dynamic-messages";
import type { Pagination } from "@/types/shared";
import type { PaymentRow } from "@/types/subscriptions";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell, StoreCell } from "./cells";
import { PaymentTabs } from "./filters";
import type { PaymentTab } from "./search-params";

// Bought through App Store or Google Play: Apple and Google refund those,
// not us (DH-155)
function isStorePurchase(payment: PaymentRow): boolean {
  return payment.source === "apple" || payment.source === "google";
}

// Whether the Refund action shows. The API has the final say (only within
// 7 days of the store's first payment); this only hides what surely fails
function canBeRefunded(payment: PaymentRow): boolean {
  if (isStorePurchase(payment)) return false;
  if (payment.status !== "paid" || payment.refunded_at) return false;
  if (!payment.refundable_until) return true;
  return new Date(payment.refundable_until).getTime() > Date.now();
}

export default function PaymentsTable({
  payments,
  meta,
  tab,
  filtered,
  toolbar,
  canEdit,
}: {
  payments: PaymentRow[];
  meta: Pagination;
  tab: PaymentTab;
  // Whether the status filter narrows the list, for the empty state
  filtered: boolean;
  toolbar: React.ReactNode;
  // subscriptions.edit: Refund
  canEdit: boolean;
}) {
  const t = useTranslations("Subscriptions.payments");
  const tCommon = useTranslations("Common");
  const tCycle = dynamicMessages(useTranslations("Subscriptions.cycles"));

  // The payment whose refund dialog is open
  const [refunding, setRefunding] = useState<PaymentRow>();

  const columns = useMemo<ColumnDef<PaymentRow>[]>(
    () => [
      {
        id: "store",
        header: t("table.store"),
        enableHiding: false,
        meta: { className: "min-w-44" },
        cell: ({ row }) => <StoreCell store={row.original.store} />,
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
        cell: ({ row }) => {
          const { plan, plan_name, cycle, cycle_label } = row.original;
          if (!plan && !plan_name) {
            return <span className="text-muted-foreground">—</span>;
          }
          return (
            <span className="flex flex-col gap-0.5">
              <span className="font-medium text-foreground">
                {plan_name || plan}
              </span>
              {cycle && (
                <span className="text-[11px] text-muted-foreground">
                  {cycle_label || (tCycle.has(cycle) ? tCycle(cycle) : cycle)}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "amount",
        header: t("table.amount"),
        cell: ({ row }) => {
          const total = row.original.invoice?.total ?? row.original.amount;
          if (!total) return <span className="text-muted-foreground">—</span>;
          const { store_fee: fee, net } = row.original;
          return (
            <span className="flex flex-col">
              <span className="font-medium tabular-nums">
                {total.formatted}
              </span>
              {fee && fee.amount > 0 && net && (
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {t("afterStoreFee", {
                    net: net.formatted,
                    fee: fee.formatted,
                  })}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "source",
        header: t("table.source"),
        cell: ({ row }) =>
          row.original.source_label || row.original.source ? (
            <span className="flex flex-col items-start gap-1">
              <span>{row.original.source_label || row.original.source}</span>
              {row.original.is_sandbox && (
                <StatusBadge status="sandbox" label={t("sandbox")} />
              )}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-1">
            <StatusBadge
              status={row.original.status}
              label={row.original.status_label}
            />
            {row.original.refund_requested &&
              row.original.status !== "refunded" && (
                <StatusBadge
                  status="refund_requested"
                  label={t("refundRequested")}
                />
              )}
          </span>
        ),
      },
      {
        id: "paid",
        header: t("table.paid"),
        cell: ({ row }) => (
          <DateCell value={row.original.paid_at ?? row.original.created_at} />
        ),
      },
      {
        id: "refundable",
        header: t("table.refundableUntil"),
        meta: { tip: t("refundableTip") },
        cell: ({ row }) =>
          isStorePurchase(row.original) ? (
            <span className="text-xs text-muted-foreground">
              {t("refundByStore", {
                store: row.original.source_label || row.original.source || "",
              })}
            </span>
          ) : (
            <DateCell value={row.original.refundable_until} />
          ),
      },
      {
        id: "invoice",
        header: t("table.invoice"),
        cell: ({ row }) => {
          const invoice = row.original.invoice;
          if (!invoice) return <span className="text-muted-foreground">—</span>;
          // The PDF needs the admin's token: app/api/invoices relays it
          return (
            <a
              href={`/api/invoices/${invoice.id}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
              // The row itself has no click handler, but keep it explicit
              onClick={(event) => event.stopPropagation()}
              className="inline-flex items-center gap-1 font-medium text-secondary tabular-nums underline-offset-2 hover:underline"
            >
              <FileTextIcon aria-hidden className="size-3.5" />
              {invoice.number || `#${invoice.id}`}
            </a>
          );
        },
      },
    ],
    [t, tCycle],
  );

  const rowActions = useMemo<DataTableRowAction<PaymentRow>[] | undefined>(
    () =>
      canEdit
        ? [
            {
              label: t("refund.button"),
              icon: Undo2Icon,
              variant: "destructive",
              onSelect: setRefunding,
              hidden: (row) => !canBeRefunded(row),
            },
          ]
        : undefined,
    [canEdit, t],
  );

  async function refund(reason: string) {
    if (!refunding) return false;
    const result = await refundPayment(refunding.id, reason);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("refund.success"));
  }

  const storeName = refunding?.store?.name ?? `#${refunding?.id ?? ""}`;
  const amount =
    refunding?.invoice?.total?.formatted ?? refunding?.amount?.formatted ?? "";

  return (
    <>
      <DataTable
        data={payments}
        meta={meta}
        columns={columns}
        getRowId={(payment) => String(payment.id)}
        header={<PaymentTabs />}
        toolbar={toolbar}
        rowActions={rowActions}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" keepParams={["tab"]} />
          ) : (
            <EmptyState
              icon={ReceiptIcon}
              title={tab === "refund_requests" ? t("emptyQueue") : t("empty")}
            />
          )
        }
      />

      <ConfirmDialog
        open={refunding !== undefined}
        onOpenChange={(open) => !open && setRefunding(undefined)}
        tone="destructive"
        icon={Undo2Icon}
        title={t("refund.title")}
        description={t("refund.description", { store: storeName, amount })}
        confirmLabel={t("refund.button")}
        onConfirm={refund}
      />
    </>
  );
}
