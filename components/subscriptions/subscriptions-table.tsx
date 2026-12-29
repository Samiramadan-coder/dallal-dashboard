"use client";

import { useCallback, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowLeftRightIcon,
  BanIcon,
  CalendarPlusIcon,
  CreditCardIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { extendTrial } from "@/lib/actions/subscriptions";
import { dynamicMessages } from "@/lib/dynamic-messages";
import type { Locale, Pagination } from "@/types/shared";
import type { Plan, SubscriptionRow } from "@/types/subscriptions";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell, StoreCell } from "./cells";
import CancelDialog from "./cancel-dialog";
import ChangePlanDialog from "./change-plan-dialog";
import ExtendTrialDialog from "./extend-trial-dialog";
import { SubscriptionsSearch, SubscriptionStatusTabs } from "./filters";
import Dash from "@/components/reusable/dash";

type Action = "extendTrial" | "changePlan" | "cancel";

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
  plans,
  canEdit,
}: {
  subscriptions: SubscriptionRow[];
  meta: Pagination;
  // Whether a tab or filter narrows the list, for the empty state
  filtered: boolean;
  toolbar: React.ReactNode;
  // For Change plan
  plans: Plan[];
  // subscriptions.edit: Extend trial, Change plan, Cancel
  canEdit: boolean;
}) {
  const t = useTranslations("Subscriptions.subscriptions");
  const tActions = useTranslations("Subscriptions.actions");
  const locale = useLocale() as Locale;

  // Kept after closing, so the dialog animates out with its content
  const [acting, setActing] = useState<{
    action: Action;
    subscription: SubscriptionRow;
  }>();
  const [actionOpen, setActionOpen] = useState(false);
  // Bumped on every open: a reopened dialog starts fresh
  const [opened, setOpened] = useState(0);

  const act = useCallback(
    (action: Action) => (subscription: SubscriptionRow) => {
      setActing({ action, subscription });
      setOpened((n) => n + 1);
      setActionOpen(true);
    },
    [],
  );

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
          const { plan, plan_name, cycle, cycle_label, next_plan } =
            row.original;
          const nextPlan = row.original.next_plan_name || next_plan;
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
              {nextPlan && (
                <span className="text-[11px] text-muted-foreground">
                  {t("nextPlan", { plan: nextPlan })}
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
            <Dash />
          ),
      },
    ],
    [t, tCycle],
  );

  const rowActions = useMemo<DataTableRowAction<SubscriptionRow>[] | undefined>(
    () =>
      canEdit
        ? [
            {
              label: tActions("extendTrial.button"),
              icon: CalendarPlusIcon,
              hidden: (row) => row.status !== "trialing",
              onSelect: act("extendTrial"),
            },
            {
              label: tActions("changePlan.button"),
              icon: ArrowLeftRightIcon,
              hidden: (row) => row.status === "cancelled",
              onSelect: act("changePlan"),
            },
            {
              label: tActions("cancel.button"),
              icon: BanIcon,
              variant: "destructive",
              separatorBefore: true,
              hidden: (row) =>
                row.status === "cancelled" || !!row.cancel_at_period_end,
              onSelect: act("cancel"),
            },
          ]
        : undefined,
    [act, canEdit, tActions],
  );

  const target = acting?.subscription;
  const name =
    target?.store?.names?.[locale] ||
    target?.store?.name ||
    `#${target?.id ?? ""}`;

  return (
    <>
      <DataTable
        data={subscriptions}
        meta={meta}
        columns={columns}
        getRowId={(subscription) => String(subscription.id)}
        tabs={<SubscriptionStatusTabs />}
        search={<SubscriptionsSearch />}
        toolbar={toolbar}
        rowActions={rowActions}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={CreditCardIcon} title={t("empty")} />
          )
        }
      />

      {target && acting?.action === "extendTrial" && (
        <ExtendTrialDialog
          key={opened}
          name={name}
          open={actionOpen}
          onOpenChange={setActionOpen}
          run={(days, reason) => extendTrial(target.id, days, reason)}
        />
      )}
      {target && acting?.action === "changePlan" && (
        <ChangePlanDialog
          key={opened}
          subscription={target}
          name={name}
          plans={plans}
          open={actionOpen}
          onOpenChange={setActionOpen}
        />
      )}
      {target && acting?.action === "cancel" && (
        <CancelDialog
          key={opened}
          subscription={target}
          name={name}
          open={actionOpen}
          onOpenChange={setActionOpen}
        />
      )}
    </>
  );
}
