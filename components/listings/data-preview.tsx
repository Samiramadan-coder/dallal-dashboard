"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import {
  EyeIcon,
  FileCheckIcon,
  FolderInputIcon,
  ImageOffIcon,
  ListFilterIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import type { Pagination } from "@/types/shared";
import type { ListingRow } from "@/types/listings";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import { CountryCell, DateCell } from "@/components/subscriptions/cells";
import UserActionDialog, {
  USER_ACTION_ICONS,
} from "@/components/users/user-action-dialog";
import Dash from "@/components/reusable/dash";
import type { ColumnDef } from "@tanstack/react-table";
import ChangeCategoryDialog from "./change-category-dialog";
import ListingDetailsDrawer from "./details-drawer";
import MaterialDialog from "./material-dialog";
import { ListingsStatusTabs, type CategoryOption } from "./filters";
import ListingActionDialog, {
  LISTING_ACTION_ICONS,
  type ListingAction,
} from "./listing-action-dialog";
import type { ListingStatusTab } from "./search-params";
import { ReviewReasons, WaitingTime } from "./cells";
import { pauseAction } from "./rules";

type Target = { id: number; title: string };

export default function DataPreview({
  listings,
  meta,
  status,
  filtered,
  search,
  toolbar,
  categories,
  canReview,
  canEdit,
  canConvert = false,
}: {
  listings: ListingRow[];
  meta: Pagination;
  // The open tab: the review queue adds its own columns and actions
  status: ListingStatusTab;
  // Some filter is on: the empty state offers to clear them
  filtered: boolean;
  // The search box above the table; left out when the page can't search
  search?: ReactNode;
  // The filters, rendered by the page
  toolbar: ReactNode;
  // The catalog's categories, to label each listing's attributes
  categories: CategoryOption[];
  // listings.review: Approve / Reject, material check
  canReview: boolean;
  // listings.edit: pause / resume, change category, remove
  canEdit: boolean;
  // users.edit, on the market page: ask a seller to open a store
  canConvert?: boolean;
}) {
  const t = useTranslations("Listings");
  const tCommon = useTranslations("Common");
  const tUsers = useTranslations("Users");

  // Kept after closing, so the drawer can animate out with its content
  const [viewing, setViewing] = useState<ListingRow>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Bumped after an action that keeps the listing in view: the drawer
  // loads it again
  const [version, setVersion] = useState(0);
  const [acting, setActing] = useState<{
    action: ListingAction;
    target: Target;
  }>();
  // Change category / material check. Kept after closing, so the dialog
  // can animate out with its content
  const [editing, setEditing] = useState<{
    kind: "category" | "material";
    listing: ListingRow;
  }>();
  const [editOpen, setEditOpen] = useState(false);
  // The account being asked to open a store
  const [converting, setConverting] = useState<{ id: number; name: string }>();

  const edit = useCallback(
    (kind: "category" | "material", listing: ListingRow) => {
      setEditing({ kind, listing });
      setEditOpen(true);
    },
    [],
  );
  const canMove = canEdit && categories.length > 0;

  const open = (listing: ListingRow) => {
    setViewing(listing);
    setDrawerOpen(true);
  };

  const reviewing = status === "under_review";

  const columns = useMemo<ColumnDef<ListingRow>[]>(() => {
    const list: ColumnDef<ListingRow>[] = [
      {
        id: "listing",
        header: t("table.listing"),
        enableHiding: false,
        meta: { className: "min-w-56" },
        cell: ({ row }) => {
          const thumb = row.original.media.find((m) => m.kind === "photo");
          return (
            <span className="flex items-center gap-2.5">
              {thumb ? (
                // eslint-disable-next-line @next/next/no-img-element -- listing photos come from the API's storage host
                <img
                  src={thumb.thumb_url ?? thumb.url}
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
                  {row.original.title}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  #{row.original.id} · {row.original.category_name}
                </span>
              </span>
            </span>
          );
        },
      },
    ];

    if (reviewing) {
      list.push({
        id: "reasons",
        header: t("table.reasons"),
        meta: { className: "min-w-44" },
        cell: ({ row }) => (
          <ReviewReasons reasons={row.original.review_reasons} />
        ),
      });
    }

    list.push(
      {
        id: "seller",
        header: t("table.seller"),
        cell: ({ row }) =>
          row.original.seller ? (
            <span className="flex flex-col gap-0.5">
              <span className="text-foreground">
                {row.original.seller.name}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {row.original.seller.type === "store" ||
                row.original.seller.type === "individual"
                  ? t(`sellerTypes.${row.original.seller.type}`)
                  : row.original.seller.type}
              </span>
            </span>
          ) : (
            <Dash />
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
        id: "price",
        header: t("table.price"),
        cell: ({ row }) =>
          row.original.price ? (
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold text-foreground tabular-nums">
                {row.original.price.formatted}
              </span>
              {row.original.badge_label && (
                <span className="text-[11px] text-muted-foreground">
                  {row.original.badge_label}
                </span>
              )}
            </span>
          ) : (
            <Dash />
          ),
      },
    );

    if (reviewing) {
      list.push({
        id: "waiting",
        header: t("table.waiting"),
        cell: ({ row }) => <WaitingTime since={row.original.published_at} />,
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
          id: "published",
          header: t("table.published"),
          cell: ({ row }) => <DateCell value={row.original.published_at} />,
        },
      );
    }

    return list;
  }, [t, reviewing]);

  const rowActions = useMemo<DataTableRowAction<ListingRow>[]>(() => {
    const actions: DataTableRowAction<ListingRow>[] = [
      {
        label: tCommon("drawer.open"),
        icon: EyeIcon,
        onSelect: (listing) => {
          setViewing(listing);
          setDrawerOpen(true);
        },
      },
    ];
    if (canReview) {
      actions.push(
        {
          label: t("approve.button"),
          icon: LISTING_ACTION_ICONS.approve,
          separatorBefore: true,
          hidden: (row) => row.status !== "under_review",
          onSelect: (listing) =>
            setActing({ action: "approve", target: listing }),
        },
        {
          label: t("reject.button"),
          icon: LISTING_ACTION_ICONS.reject,
          variant: "destructive",
          hidden: (row) => row.status !== "under_review",
          onSelect: (listing) =>
            setActing({ action: "reject", target: listing }),
        },
      );
    }
    if (canReview) {
      actions.push({
        label: t("material.button"),
        icon: FileCheckIcon,
        separatorBefore: true,
        hidden: (row) => !row.has_material_certificate,
        onSelect: (listing) => edit("material", listing),
      });
    }
    if (canEdit) {
      actions.push(
        {
          label: t("pause.button"),
          icon: LISTING_ACTION_ICONS.pause,
          separatorBefore: true,
          hidden: (row) => pauseAction(row) !== "pause",
          onSelect: (listing) =>
            setActing({ action: "pause", target: listing }),
        },
        {
          label: t("resume.button"),
          icon: LISTING_ACTION_ICONS.resume,
          hidden: (row) => pauseAction(row) !== "resume",
          onSelect: (listing) =>
            setActing({ action: "resume", target: listing }),
        },
      );
      if (canMove) {
        actions.push({
          label: t("changeCategory.button"),
          icon: FolderInputIcon,
          onSelect: (listing) => edit("category", listing),
        });
      }
      actions.push({
        label: t("remove.button"),
        icon: LISTING_ACTION_ICONS.remove,
        variant: "destructive",
        separatorBefore: true,
        onSelect: (listing) => setActing({ action: "remove", target: listing }),
      });
    }
    if (canConvert) {
      actions.push({
        label: tUsers("convert.button"),
        icon: USER_ACTION_ICONS.convert,
        separatorBefore: true,
        hidden: (row) => !row.user,
        onSelect: (listing) => setConverting(listing.user ?? undefined),
      });
    }
    return actions;
  }, [canReview, canEdit, canConvert, canMove, edit, t, tCommon, tUsers]);

  return (
    <>
      <DataTable
        data={listings}
        meta={meta}
        columns={columns}
        getRowId={(listing) => String(listing.id)}
        tabs={<ListingsStatusTabs />}
        search={search}
        toolbar={toolbar}
        rowActions={rowActions}
        onRowClick={open}
        emptyState={
          filtered ? (
            <EmptyState variant="filtered" />
          ) : (
            <EmptyState
              icon={ListFilterIcon}
              title={reviewing ? t("emptyQueue") : t("empty")}
            />
          )
        }
      />

      {viewing && (
        <ListingDetailsDrawer
          key={viewing.id}
          listing={viewing}
          categories={categories}
          version={version}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          canReview={canReview}
          canEdit={canEdit}
          onAction={(action, target) => setActing({ action, target })}
          onChangeCategory={(listing) => edit("category", listing)}
          onCheckMaterial={(listing) => edit("material", listing)}
          onConvert={canConvert ? setConverting : undefined}
        />
      )}

      {editing?.kind === "category" && (
        <ChangeCategoryDialog
          // Not the id alone: the open drawer beside it has that key
          key={`category-${editing.listing.id}`}
          listing={editing.listing}
          categories={categories}
          open={editOpen}
          onOpenChange={setEditOpen}
          onDone={() => setVersion((n) => n + 1)}
        />
      )}
      {editing?.kind === "material" && (
        <MaterialDialog
          key={`material-${editing.listing.id}`}
          listing={editing.listing}
          open={editOpen}
          onOpenChange={setEditOpen}
          onDone={() => setVersion((n) => n + 1)}
        />
      )}

      {canConvert && (
        <UserActionDialog
          action={converting ? "convert" : undefined}
          user={converting}
          onOpenChange={(next) => !next && setConverting(undefined)}
        />
      )}

      <ListingActionDialog
        action={acting?.action}
        target={acting?.target}
        onOpenChange={(next) => !next && setActing(undefined)}
        onDone={(action) =>
          // Approved, rejected or removed, the listing leaves this tab:
          // nothing left to show in the drawer. Paused or resumed, it shows
          // its new state
          action === "pause" || action === "resume"
            ? setVersion((n) => n + 1)
            : setDrawerOpen(false)
        }
      />
    </>
  );
}
