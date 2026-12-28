"use client";

import { useTranslations } from "next-intl";

import { getSellRequest } from "@/lib/actions/sell-requests";
import type { SellRequestRow } from "@/types/sell-requests";
import { Button } from "@/components/ui/button";
import DetailsDrawer from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useDetail } from "@/components/reusable/use-detail";
import {
  SELL_REQUEST_ACTION_ICONS,
  type SellRequestAction,
} from "./action-dialog";
import DrawerBody from "./drawer-body";

// The states an admin can still close: open, or a chosen offer's deal
const CLOSABLE = ["open", "offer_chosen"];

// Loaded on open (GET /sell-requests/{id}); the row fills the header
// meanwhile. Approve / Reject while under review; Extend / Close while it's
// with the stores, Close while a deal is running
export default function SellRequestDetailsDrawer({
  item,
  open,
  onOpenChange,
  canReview,
  canOpenChat,
  version,
  onAction,
  onConvert,
}: {
  item: SellRequestRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // listings.review
  canReview: boolean;
  // conversations.view: the deal links to its chat
  canOpenChat: boolean;
  // Bumped after an action that keeps the request in view: loads it again
  version: number;
  onAction: (action: SellRequestAction, item: SellRequestRow) => void;
  // users.edit: ask the seller to open a store
  onConvert?: (user: { id: number; name: string }) => void;
}) {
  const t = useTranslations("SellRequests");
  const { status, detail, retry } = useDetail(getSellRequest, [item.id], {
    version,
  });

  const current: SellRequestRow | undefined = detail
    ? { ...item, ...detail }
    : undefined;
  const shown = current ?? item;

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={shown.type_name || shown.category_name}
      description={
        <span>
          <span className="font-mono">#{shown.id}</span> · {shown.category_name}
        </span>
      }
      headerActions={
        <StatusBadge status={shown.status} label={shown.status_label} />
      }
      status={status}
      onRetry={retry}
      footer={
        current && canReview && current.status === "under_review" ? (
          <>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("reject", current)}
            >
              <SELL_REQUEST_ACTION_ICONS.reject />
              {t("reject.button")}
            </Button>
            <Button onClick={() => onAction("approve", current)}>
              <SELL_REQUEST_ACTION_ICONS.approve />
              {t("approve.button")}
            </Button>
          </>
        ) : current && canReview && CLOSABLE.includes(current.status) ? (
          <>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("close", current)}
            >
              <SELL_REQUEST_ACTION_ICONS.close />
              {t("close.button")}
            </Button>
            {current.status === "open" && (
              <Button onClick={() => onAction("extend", current)}>
                <SELL_REQUEST_ACTION_ICONS.extend />
                {t("extend.button")}
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      {current && (
        <DrawerBody
          item={current}
          canOpenChat={canOpenChat}
          onConvert={onConvert}
        />
      )}
    </DetailsDrawer>
  );
}
