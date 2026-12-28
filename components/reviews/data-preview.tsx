"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { StarIcon, StoreIcon, UserSearchIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import type { ReviewRow } from "@/types/reviews";
import type { Pagination } from "@/types/shared";
import { RESET_PAGE } from "@/components/common/data-table/search-params";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell } from "@/components/subscriptions/cells";
import { ReviewsVisibilityTabs, useReviewsParams } from "./filters";
import ReviewActionDialog, {
  REVIEW_ACTION_ICONS,
  type ReviewAction,
  type ReviewTarget,
} from "./review-action-dialog";

export default function DataPreview({
  reviews,
  meta,
  filtered,
  search,
  toolbar,
  canHandle,
  canWarn,
}: {
  reviews: ReviewRow[];
  meta: Pagination;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The search box above the table; left out when the page can't search
  search?: ReactNode;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // reports.handle: Hide / Show again
  canHandle: boolean;
  // users.sanction: Warn reviewer
  canWarn: boolean;
}) {
  const t = useTranslations("Reviews");
  const format = useFormatter();
  const [, setParams] = useReviewsParams();

  const [acting, setActing] = useState<{
    action: ReviewAction;
    target: ReviewTarget;
  }>();

  const columns = useMemo<ColumnDef<ReviewRow>[]>(
    () => [
      {
        id: "subject",
        header: t("table.subject"),
        enableHiding: false,
        meta: { className: "min-w-44" },
        cell: ({ row }) => {
          const { id, store, seller_user_id } = row.original;
          return (
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold text-foreground">
                {store?.name ??
                  (seller_user_id
                    ? t("filters.sellerChip", { id: String(seller_user_id) })
                    : "—")}
              </span>
              <span className="text-[11px] text-muted-foreground">#{id}</span>
            </span>
          );
        },
      },
      {
        id: "reviewer",
        header: t("table.reviewer"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            {row.original.reviewer?.name ?? "—"}
            <span className="text-[11px] text-muted-foreground">
              {t(row.original.deal_id === null ? "unverified" : "verified")}
            </span>
          </span>
        ),
      },
      {
        id: "rating",
        header: t("table.rating"),
        cell: ({ row }) => {
          const { rating, axes } = row.original;
          return (
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1 font-semibold text-foreground tabular-nums">
                <StarIcon
                  aria-hidden
                  className="size-3.5 fill-primary text-primary"
                />
                {format.number(rating, { maximumFractionDigits: 1 })}
              </span>
              {axes &&
                (["accuracy", "response", "fair_price"] as const).map((key) => (
                  <span
                    key={key}
                    className="whitespace-nowrap text-[11px] text-muted-foreground"
                  >
                    {t(`axes.${key}`)}: {format.number(axes[key])}
                  </span>
                ))}
            </span>
          );
        },
      },
      {
        id: "review",
        header: t("table.review"),
        meta: { className: "min-w-64 whitespace-normal" },
        cell: ({ row }) => {
          const { text, reply } = row.original;
          return (
            <span className="flex max-w-md flex-col gap-1.5">
              <span className="text-pretty text-foreground">{text ?? "—"}</span>
              {row.original.signs.length > 0 && (
                <span className="flex flex-wrap gap-1.5">
                  {row.original.signs.map((flag) => (
                    <StatusBadge
                      key={flag}
                      status={flag === "no_deal" ? "pending" : "rejected"}
                      label={t(`flags.${flag}`)}
                    />
                  ))}
                </span>
              )}
              {reply && (
                <span className="rounded-md bg-muted px-2 py-1.5 text-[12px] text-pretty text-foreground">
                  <span className="font-semibold">{t("reply")}: </span>
                  {reply.text}
                </span>
              )}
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
        id: "date",
        header: t("table.date"),
        cell: ({ row }) => <DateCell value={row.original.created_at} />,
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => {
          const { hidden, hidden_reason } = row.original;
          return (
            <span className="flex max-w-52 flex-col gap-1">
              <StatusBadge
                status={hidden ? "rejected" : "active"}
                label={t(hidden ? "tabs.hidden" : "tabs.visible")}
              />
              {hidden && hidden_reason && (
                <span className="whitespace-normal text-[11px] text-muted-foreground">
                  {hidden_reason}
                </span>
              )}
            </span>
          );
        },
      },
    ],
    [t, format],
  );

  const rowActions = useMemo<DataTableRowAction<ReviewRow>[]>(() => {
    const actions: DataTableRowAction<ReviewRow>[] = [
      {
        label: t("storeReviews"),
        icon: StoreIcon,
        hidden: (row) => !row.store,
        onSelect: (review) =>
          // Everything about them, hidden ones too
          void setParams({
            store: review.store?.id ?? null,
            seller: null,
            visibility: "all",
            ...RESET_PAGE,
          }),
      },
      {
        label: t("sellerReviews"),
        icon: UserSearchIcon,
        hidden: (row) => !row.seller_user_id,
        onSelect: (review) =>
          void setParams({
            seller: review.seller_user_id,
            store: null,
            visibility: "all",
            ...RESET_PAGE,
          }),
      },
    ];
    if (canHandle) {
      const act = (action: ReviewAction, review: ReviewRow) =>
        setActing({
          action,
          target: {
            id: review.id,
            name: review.reviewer?.name ?? `#${review.id}`,
          },
        });

      actions.push(
        {
          label: t("hide.button"),
          icon: REVIEW_ACTION_ICONS.hide,
          variant: "destructive",
          separatorBefore: true,
          hidden: (row) => row.hidden,
          onSelect: (review) => act("hide", review),
        },
        {
          label: t("unhide.button"),
          icon: REVIEW_ACTION_ICONS.unhide,
          separatorBefore: true,
          hidden: (row) => !row.hidden,
          onSelect: (review) => act("unhide", review),
        },
      );
    }
    if (canWarn) {
      actions.push({
        label: t("warn.button"),
        icon: REVIEW_ACTION_ICONS.warn,
        variant: "destructive",
        separatorBefore: !canHandle,
        hidden: (row) => !row.reviewer_user_id,
        onSelect: (review) => {
          if (!review.reviewer_user_id) return;
          setActing({
            action: "warn",
            target: {
              id: review.reviewer_user_id,
              name: review.reviewer?.name ?? `#${review.id}`,
            },
          });
        },
      });
    }
    return actions;
  }, [canHandle, canWarn, setParams, t]);

  return (
    <>
      <DataTable
        data={reviews}
        meta={meta}
        columns={columns}
        getRowId={(review) => String(review.id)}
        tabs={<ReviewsVisibilityTabs />}
        search={search}
        toolbar={toolbar}
        rowActions={rowActions}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState icon={StarIcon} title={t("empty")} />
          )
        }
      />

      <ReviewActionDialog
        action={acting?.action}
        target={acting?.target}
        onOpenChange={(next) => !next && setActing(undefined)}
      />
    </>
  );
}
