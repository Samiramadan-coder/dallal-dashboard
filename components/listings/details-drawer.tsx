"use client";

import { FolderInputIcon, MoreHorizontalIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { getListing } from "@/lib/actions/listings";
import type { ListingRow } from "@/types/listings";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DetailsDrawer from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useMenuAction } from "@/components/reusable/use-menu-action";
import { useDetail } from "@/components/reusable/use-detail";
import type { CategoryOption } from "./filters";
import {
  LISTING_ACTION_ICONS,
  type ListingAction,
} from "./listing-action-dialog";
import DrawerBody from "./drawer-body";
import { type Current, pauseAction } from "./rules";

type Target = { id: number; title: string };

// One listing, loaded on open (GET /admin/listings/{id}) for its labelled
// attributes; the row fills the header meanwhile. Approve / Reject while
// under review; pause / resume, change category and remove with
// listings.edit; the material check with listings.review
export default function ListingDetailsDrawer({
  listing,
  categories,
  version,
  open,
  onOpenChange,
  canReview,
  canEdit,
  onAction,
  onChangeCategory,
  onCheckMaterial,
  onConvert,
}: {
  listing: ListingRow;
  // The catalog's categories: type names, and whether "Change category"
  // can show. Empty when the admin can't read the catalog
  categories: CategoryOption[];
  // Bumped after an action that changes the listing: loads it again
  version: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // listings.review: Approve / Reject, material check
  canReview: boolean;
  // listings.edit: pause / resume, change category, remove
  canEdit: boolean;
  onAction: (action: ListingAction, target: Target) => void;
  onChangeCategory: (listing: Current) => void;
  onCheckMaterial: (listing: Current) => void;
  // Set when the admin may ask the seller to open a store
  onConvert?: (user: { id: number; name: string }) => void;
}) {
  const t = useTranslations("Listings");
  const menu = useMenuAction();
  const { status, detail, retry } = useDetail(getListing, [listing.id], {
    version,
  });

  const current: Current | undefined = detail
    ? { ...listing, ...detail }
    : undefined;
  const shown = current ?? listing;

  const reviewable = canReview && shown.status === "under_review";
  const pause = canEdit ? pauseAction(shown) : null;
  const canMove = canEdit && categories.length > 0;

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={shown.title}
      description={
        <span>
          <span className="font-mono">#{shown.id}</span> · {shown.category_name}
        </span>
      }
      headerActions={
        <>
          <StatusBadge status={shown.status} label={shown.status_label} />
          {current && canEdit && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("moreActions")}
                  title={t("moreActions")}
                >
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                onCloseAutoFocus={menu.onCloseAutoFocus}
              >
                {canMove && (
                  <DropdownMenuItem
                    onSelect={() =>
                      menu.choose(() => onChangeCategory(current))
                    }
                  >
                    <FolderInputIcon />
                    {t("changeCategory.button")}
                  </DropdownMenuItem>
                )}
                {canMove && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() =>
                    menu.choose(() => onAction("remove", current))
                  }
                >
                  <LISTING_ACTION_ICONS.remove />
                  {t("remove.button")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </>
      }
      status={status}
      onRetry={retry}
      footer={
        current &&
        (reviewable ? (
          <>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("reject", current)}
            >
              <LISTING_ACTION_ICONS.reject />
              {t("reject.button")}
            </Button>
            <Button onClick={() => onAction("approve", current)}>
              <LISTING_ACTION_ICONS.approve />
              {t("approve.button")}
            </Button>
          </>
        ) : (
          pause && (
            <PauseButton
              action={pause}
              onClick={() => onAction(pause, current)}
            />
          )
        ))
      }
    >
      {current && (
        <DrawerBody
          listing={current}
          categories={categories}
          canReview={canReview}
          onCheckMaterial={() => onCheckMaterial(current)}
          onConvert={onConvert}
        />
      )}
    </DetailsDrawer>
  );
}

function PauseButton({
  action,
  onClick,
}: {
  action: "pause" | "resume";
  onClick: () => void;
}) {
  const t = useTranslations("Listings");
  const Icon = LISTING_ACTION_ICONS[action];
  return (
    <Button variant="outline" onClick={onClick}>
      <Icon />
      {t(`${action}.button`)}
    </Button>
  );
}
