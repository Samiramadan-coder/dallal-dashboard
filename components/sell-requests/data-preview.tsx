"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  EyeIcon,
  HandCoinsIcon,
  ImageOffIcon,
  UserSearchIcon,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import type { Pagination } from "@/types/shared";
import type { SellRequestRow } from "@/types/sell-requests";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell } from "@/components/subscriptions/cells";
import { WaitingTime } from "@/components/listings/cells";
import { useVerificationLabels } from "@/components/verifications/use-verification-labels";
import UserActionDialog, {
  USER_ACTION_ICONS,
} from "@/components/users/user-action-dialog";
import SellRequestActionDialog, {
  SELL_REQUEST_ACTION_ICONS,
  type ActionTarget,
  type SellRequestAction,
} from "./action-dialog";
import { Flags } from "./cells";
import SellRequestDetailsDrawer from "./details-drawer";
import { SellRequestsStatusTabs, useSellRequestsParams } from "./filters";
import { type SellRequestStatusTab } from "./search-params";
import Dash from "@/components/reusable/dash";

// What the confirm dialog calls the request: "Ring #12"
function targetOf(item: SellRequestRow): ActionTarget {
  return {
    id: item.id,
    name: `${item.type_name || item.category_name} #${item.id}`,
  };
}

export default function DataPreview({
  sellRequests,
  meta,
  status,
  filtered,
  toolbar,
  canReview,
  canOpenChat,
  canConvert = false,
}: {
  sellRequests: SellRequestRow[];
  meta: Pagination;
  // The open tab: the review queue has its own columns
  status: SellRequestStatusTab;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // listings.review: Approve / Reject, Extend / Close
  canReview: boolean;
  // conversations.view: a deal links to its chat
  canOpenChat: boolean;
  // users.edit: ask a seller to open a store
  canConvert?: boolean;
}) {
  const t = useTranslations("SellRequests");
  const tUsers = useTranslations("Users");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const { label } = useVerificationLabels();
  const [, setParams] = useSellRequestsParams();

  // Kept after closing, so the drawer can animate out with its content
  const [viewing, setViewing] = useState<SellRequestRow>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Bumped after an action that keeps the request in view: the drawer
  // loads it again
  const [version, setVersion] = useState(0);
  // The seller being asked to open a store
  const [converting, setConverting] = useState<{ id: number; name: string }>();
  const [acting, setActing] = useState<{
    action: SellRequestAction;
    target: ActionTarget;
  }>();

  const open = (item: SellRequestRow) => {
    setViewing(item);
    setDrawerOpen(true);
  };

  const reviewing = status === "under_review";

  const columns = useMemo<ColumnDef<SellRequestRow>[]>(() => {
    const list: ColumnDef<SellRequestRow>[] = [
      {
        id: "item",
        header: t("table.item"),
        enableHiding: false,
        meta: { className: "min-w-52" },
        cell: ({ row }) => {
          const photo = row.original.photos?.[0];
          return (
            <span className="flex items-center gap-2.5">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- signed photo URLs from the API's host
                <img
                  src={photo}
                  alt=""
                  className="size-10 shrink-0 rounded-md border border-border object-cover"
                />
              ) : (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-dashed border-border text-muted-foreground">
                  <ImageOffIcon aria-hidden className="size-3.5" />
                </span>
              )}
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-semibold text-foreground">
                  {row.original.type_name || row.original.category_name}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  #{row.original.id} · {row.original.category_name}
                </span>
              </span>
            </span>
          );
        },
      },
      {
        id: "seller",
        header: t("table.seller"),
        cell: ({ row }) =>
          row.original.user ? (
            <span className="flex flex-col gap-0.5">
              <span className="text-foreground">{row.original.user.name}</span>
              <span className="text-[11px] text-muted-foreground">
                {label("accountLevel", row.original.user.account_level)}
              </span>
            </span>
          ) : (
            <Dash />
          ),
      },
      {
        id: "location",
        header: t("table.location"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <CountryCell
              country={row.original.countryInfo}
              code={row.original.country}
            />
            {row.original.city && (
              <span className="text-[11px] text-muted-foreground">
                {row.original.city.name}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "price",
        header: t("table.price"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground tabular-nums">
              {row.original.expected_price?.formatted ?? "—"}
            </span>
            {row.original.estimate && (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {t("estimateValue", {
                  value: row.original.estimate.formatted,
                })}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "flags",
        header: t("table.flags"),
        cell: ({ row }) => <Flags flags={row.original.flags} />,
      },
    ];

    if (reviewing) {
      list.push({
        id: "waiting",
        header: t("table.waiting"),
        cell: ({ row }) => <WaitingTime since={row.original.created_at} />,
      });
    } else {
      list.push(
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
          id: "offers",
          header: t("table.offers"),
          cell: ({ row }) => (
            <span className="flex flex-col gap-0.5">
              <span className="text-foreground tabular-nums">
                {format.number(row.original.offers_count)}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {t("storesReached", { count: row.original.merchants_reached })}
              </span>
            </span>
          ),
        },
        {
          id: "created",
          header: t("table.created"),
          cell: ({ row }) => <DateCell value={row.original.created_at} />,
        },
      );
    }

    return list;
  }, [t, format, label, reviewing]);

  const rowActions = useMemo<DataTableRowAction<SellRequestRow>[]>(() => {
    const actions: DataTableRowAction<SellRequestRow>[] = [
      {
        label: tCommon("drawer.open"),
        icon: EyeIcon,
        onSelect: (item) => {
          setViewing(item);
          setDrawerOpen(true);
        },
      },
      {
        label: t("sellerRequests"),
        icon: UserSearchIcon,
        hidden: (row) => !row.user,
        onSelect: (item) =>
          // Their whole history, not only what waits for review
          void setParams({
            user: item.user?.id ?? null,
            status: "all",
            ...RESET_PAGE,
          }),
      },
    ];
    if (canReview) {
      actions.push(
        {
          label: t("approve.button"),
          icon: SELL_REQUEST_ACTION_ICONS.approve,
          separatorBefore: true,
          hidden: (row) => row.status !== "under_review",
          onSelect: (item) =>
            setActing({ action: "approve", target: targetOf(item) }),
        },
        {
          label: t("reject.button"),
          icon: SELL_REQUEST_ACTION_ICONS.reject,
          variant: "destructive",
          hidden: (row) => row.status !== "under_review",
          onSelect: (item) =>
            setActing({ action: "reject", target: targetOf(item) }),
        },
        {
          label: t("extend.button"),
          icon: SELL_REQUEST_ACTION_ICONS.extend,
          separatorBefore: true,
          hidden: (row) => row.status !== "open",
          onSelect: (item) =>
            setActing({ action: "extend", target: targetOf(item) }),
        },
        {
          label: t("close.button"),
          icon: SELL_REQUEST_ACTION_ICONS.close,
          variant: "destructive",
          hidden: (row) => !["open", "offer_chosen"].includes(row.status),
          onSelect: (item) =>
            setActing({ action: "close", target: targetOf(item) }),
        },
      );
    }
    if (canConvert) {
      actions.push({
        label: tUsers("convert.button"),
        icon: USER_ACTION_ICONS.convert,
        separatorBefore: true,
        hidden: (row) => !row.user,
        onSelect: (item) => setConverting(item.user ?? undefined),
      });
    }
    return actions;
  }, [canReview, canConvert, setParams, t, tCommon, tUsers]);

  return (
    <>
      <DataTable
        data={sellRequests}
        meta={meta}
        columns={columns}
        getRowId={(item) => String(item.id)}
        tabs={<SellRequestsStatusTabs />}
        toolbar={toolbar}
        rowActions={rowActions}
        onRowClick={open}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState
              icon={HandCoinsIcon}
              title={reviewing ? t("emptyQueue") : t("empty")}
            />
          )
        }
      />

      {viewing && (
        <SellRequestDetailsDrawer
          key={viewing.id}
          item={viewing}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          canReview={canReview}
          canOpenChat={canOpenChat}
          version={version}
          onAction={(action, item) =>
            setActing({ action, target: targetOf(item) })
          }
          onConvert={canConvert ? setConverting : undefined}
        />
      )}

      {canConvert && (
        <UserActionDialog
          action={converting ? "convert" : undefined}
          user={converting}
          onOpenChange={(next) => !next && setConverting(undefined)}
        />
      )}

      <SellRequestActionDialog
        action={acting?.action}
        target={acting?.target}
        onOpenChange={(next) => !next && setActing(undefined)}
        onDone={(action) =>
          // Reviewed, it leaves the queue: nothing left to show in the
          // drawer. Extended or closed, it shows its new state
          action === "extend" || action === "close"
            ? setVersion((n) => n + 1)
            : setDrawerOpen(false)
        }
      />
    </>
  );
}
