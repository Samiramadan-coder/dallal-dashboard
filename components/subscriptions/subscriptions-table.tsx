"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { CreditCardIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { dynamicMessages } from "@/lib/dynamic-messages";
import type { Pagination } from "@/types/shared";
import type { SubscriptionRow } from "@/types/subscriptions";
import DataTable from "@/components/common/data-table/data-table";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell, StoreCell } from "./cells";
import { SubscriptionStatusTabs } from "./filters";

// The date that matters for the status: when the trial or grace ends, else
// when the period renews (or ends, when cancelling)
function keyDate(row: SubscriptionRow): {
  value: string | null | undefined;
  kind: "trialEnds" | "graceEnds" | "endsOn" | "renewsOn";
} {
  if (row.status === "trialing") {
    return { value: row.trial_ends_at, kind: "trialEnds" };
  }
  if (row.status === "grace" || row.status === "past_due") {
    return { value: row.grace_ends_at, kind: "graceEnds" };
  }
  return {
    value: row.current_period_end,
    kind:
      row.cancel_at_period_end || row.status === "cancelled"
        ? "endsOn"
        : "renewsOn",
  };
}

export default function SubscriptionsTable({
  subscriptions,
  meta,
  filtered,
  toolbar,
}: {
  subscriptions: SubscriptionRow[];
  meta: Pagination;
  // Whether a tab or filter narrows the list, for the empty state
  filtered: boolean;
  toolbar: React.ReactNode;
}) {
  const t = useTranslations("Subscriptions.subscriptions");
  // Plan keys and cycles come from the API
  const tCycle = dynamicMessages(useTranslations("Subscriptions.cycles"));

  const columns = useMemo<ColumnDef<SubscriptionRow>[]>(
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
          const { plan, plan_name, cycle, next_plan } = row.original;
          return (
            <span className="flex flex-col gap-0.5">
              <span className="font-medium text-foreground">
                {plan_name || plan}
              </span>
              {cycle && (
                <span className="text-[11px] text-muted-foreground">
                  {tCycle.has(cycle) ? tCycle(cycle) : cycle}
                </span>
              )}
              {next_plan && (
                <span className="text-[11px] text-muted-foreground">
                  {t("nextPlan", { plan: next_plan })}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <StatusBadge
              status={row.original.status}
              label={row.original.status_label}
            />
            {row.original.cancel_at_period_end &&
              row.original.status !== "cancelled" && (
                <span className="text-[11px] text-muted-foreground">
                  {t("cancelsAtPeriodEnd")}
                </span>
              )}
          </span>
        ),
      },
      {
        id: "date",
        header: t("table.date"),
        cell: ({ row }) => {
          const { value, kind } = keyDate(row.original);
          return <DateCell value={value} hint={value ? t(kind) : undefined} />;
        },
      },
      {
        id: "amount",
        header: t("table.amount"),
        cell: ({ row }) =>
          row.original.amount ? (
            <span className="tabular-nums">
              {row.original.amount.formatted}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
    ],
    [t, tCycle],
  );

  return (
    <DataTable
      data={subscriptions}
      meta={meta}
      columns={columns}
      getRowId={(subscription) => String(subscription.id)}
      header={<SubscriptionStatusTabs />}
      toolbar={toolbar}
      emptyState={
        filtered ? (
          <EmptyState variant="filtered" />
        ) : (
          <EmptyState icon={CreditCardIcon} title={t("empty")} />
        )
      }
    />
  );
}
