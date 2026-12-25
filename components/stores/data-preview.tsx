"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { EyeIcon, PencilIcon, StarIcon, StoreIcon } from "lucide-react";
import { useFormatter, useLocale, useNow, useTranslations } from "next-intl";

import type { Locale, Pagination } from "@/types/shared";
import type { StoreRow } from "@/types/stores";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell } from "@/components/subscriptions/cells";
import StoreDetailsDrawer, { availabilityAction } from "./details-drawer";
import { StoresStatusTabs } from "./filters";
import StoreActionDialog, {
  STORE_ACTION_ICONS,
  type StoreAction,
} from "./store-action-dialog";

export default function DataPreview({
  stores,
  meta,
  filtered,
  search,
  toolbar,
  planNames,
  canSuspend,
  canEdit,
  canExtendTrial,
  canViewReports,
}: {
  stores: StoreRow[];
  meta: Pagination;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The search box above the table; left out when the page can't search
  search?: ReactNode;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // Plan key → its name, from GET /admin/plans: the list sends the key only
  planNames: Record<string, Record<Locale, string>>;
  // stores.suspend: Suspend / Unsuspend
  canSuspend: boolean;
  // stores.edit: public info, approve / reject branches, unavailable /
  // available
  canEdit: boolean;
  // subscriptions.edit: extend a free trial
  canExtendTrial: boolean;
  // reports.view: the drawer's reviews and reports
  canViewReports: boolean;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const now = useNow();
  const t = useTranslations("Stores");
  const tCommon = useTranslations("Common");

  // Kept after closing, so the drawer can animate out with its content
  const [viewing, setViewing] = useState<StoreRow>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Bumped on every open and after an action: the drawer loads again
  const [opened, setOpened] = useState(0);
  // The row menu's "Edit info": the drawer opens with the dialog up
  const [editing, setEditing] = useState(false);

  const [acting, setActing] = useState<{
    action: StoreAction;
    target: { id: number; name: string };
  }>();

  const open = (store: StoreRow) => {
    setEditing(false);
    setViewing(store);
    setOpened((n) => n + 1);
    setDrawerOpen(true);
  };

  const columns = useMemo<ColumnDef<StoreRow>[]>(
    () => [
      {
        id: "store",
        header: t("table.store"),
        enableHiding: false,
        meta: { className: "min-w-44" },
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground">
              {row.original.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              #{row.original.id}
              {row.original.owner && ` · ${row.original.owner.name}`}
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
        id: "city",
        header: t("table.city"),
        cell: ({ row }) =>
          row.original.city?.name ?? (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "plan",
        header: t("table.plan"),
        cell: ({ row }) =>
          row.original.plan ? (
            <span className="flex flex-col items-start gap-1">
              {planNames[row.original.plan]?.[locale] ?? row.original.plan}
              {row.original.plan_status && (
                <StatusBadge
                  status={row.original.plan_status}
                  label={row.original.plan_status_label ?? undefined}
                />
              )}
            </span>
          ) : (
            <span className="text-muted-foreground">{t("noPlan")}</span>
          ),
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => {
          const sanction = row.original.owner_sanction;
          return (
            <span className="flex flex-col items-start gap-1">
              <StatusBadge
                status={row.original.status}
                label={row.original.status_label}
              />
              {sanction && (
                <span
                  className="text-[11px] font-medium text-destructive"
                  title={sanction.reason ?? undefined}
                >
                  {sanction.note ||
                    t("ownerSanction", {
                      status: sanction.status_label,
                    })}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "listings",
        header: t("table.listings"),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {format.number(row.original.listings_count)}
          </span>
        ),
      },
      {
        id: "rating",
        header: t("table.rating"),
        cell: ({ row }) => {
          const average = row.original.rating?.average ?? null;
          return average === null ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            <span className="flex items-center gap-1 tabular-nums">
              <StarIcon
                aria-hidden
                className="size-3.5 fill-primary text-primary"
              />
              {format.number(average, { maximumFractionDigits: 1 })}
            </span>
          );
        },
      },
      {
        id: "licence",
        header: t("table.licence"),
        cell: ({ row }) => {
          const expires = row.original.licence_expires_at;
          return (
            <span className="flex flex-col items-start gap-1">
              <DateCell value={expires} />
              {expires && new Date(expires) < now && (
                <StatusBadge status="rejected" label={t("details.expired")} />
              )}
            </span>
          );
        },
      },
      {
        id: "branches",
        header: t("table.pendingBranches"),
        cell: ({ row }) =>
          row.original.pending_branches > 0 ? (
            <StatusBadge
              status="pending"
              label={t("pendingCount", {
                count: row.original.pending_branches,
              })}
            />
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "followers",
        header: t("table.followers"),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {format.number(row.original.followers_count)}
          </span>
        ),
      },
      {
        id: "joined",
        header: t("table.joined"),
        cell: ({ row }) => <DateCell value={row.original.created_at} />,
      },
    ],
    [t, format, planNames, locale, now],
  );

  const rowActions = useMemo<DataTableRowAction<StoreRow>[]>(() => {
    const actions: DataTableRowAction<StoreRow>[] = [
      {
        label: tCommon("drawer.open"),
        icon: EyeIcon,
        onSelect: (store) => {
          setEditing(false);
          setViewing(store);
          setOpened((n) => n + 1);
          setDrawerOpen(true);
        },
      },
    ];
    if (canEdit) {
      actions.push({
        label: t("edit.button"),
        icon: PencilIcon,
        onSelect: (store) => {
          setEditing(true);
          setViewing(store);
          setOpened((n) => n + 1);
          setDrawerOpen(true);
        },
      });
      for (const action of ["unavailable", "available"] as const) {
        actions.push({
          label: t(`${action}.button`),
          icon: STORE_ACTION_ICONS[action],
          variant: action === "unavailable" ? "destructive" : undefined,
          separatorBefore: true,
          hidden: (row) => availabilityAction(row.status) !== action,
          onSelect: (store) => setActing({ action, target: store }),
        });
      }
    }
    if (canSuspend) {
      actions.push(
        {
          label: t("suspend.button"),
          icon: STORE_ACTION_ICONS.suspend,
          variant: "destructive",
          separatorBefore: true,
          hidden: (row) => row.status === "suspended",
          onSelect: (store) => setActing({ action: "suspend", target: store }),
        },
        {
          label: t("unsuspend.button"),
          icon: STORE_ACTION_ICONS.unsuspend,
          separatorBefore: true,
          hidden: (row) => row.status !== "suspended",
          onSelect: (store) =>
            setActing({ action: "unsuspend", target: store }),
        },
      );
    }
    return actions;
  }, [canEdit, canSuspend, t, tCommon]);

  return (
    <>
      <DataTable
        data={stores}
        meta={meta}
        columns={columns}
        getRowId={(store) => String(store.id)}
        tabs={<StoresStatusTabs />}
        search={search}
        toolbar={toolbar}
        rowActions={rowActions}
        onRowClick={open}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={StoreIcon} title={t("empty")} />
          )
        }
      />

      {viewing && (
        <StoreDetailsDrawer
          key={`${viewing.id}-${opened}`}
          store={viewing}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          canSuspend={canSuspend}
          canEdit={canEdit}
          canExtendTrial={canExtendTrial}
          canViewReports={canViewReports}
          startEditing={editing}
          onAction={(action, target) => setActing({ action, target })}
        />
      )}

      <StoreActionDialog
        action={acting?.action}
        target={acting?.target}
        onOpenChange={(next) => !next && setActing(undefined)}
        // Reload the drawer so it shows the new status
        onDone={() => {
          setEditing(false);
          setOpened((n) => n + 1);
        }}
      />
    </>
  );
}
