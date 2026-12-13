"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  CheckIcon,
  PauseIcon,
  PlayIcon,
  Trash2Icon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import {
  approveListing,
  pauseListing,
  rejectListing,
  removeListing,
  resumeListing,
} from "@/lib/actions/listings";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

export type ListingAction =
  "approve" | "reject" | "pause" | "resume" | "remove";

export const LISTING_ACTION_ICONS: Record<ListingAction, LucideIcon> = {
  approve: CheckIcon,
  reject: XIcon,
  pause: PauseIcon,
  resume: PlayIcon,
  remove: Trash2Icon,
};

const RUN: Record<
  ListingAction,
  (id: number, reason: string) => ReturnType<typeof approveListing>
> = {
  approve: (id) => approveListing(id),
  reject: rejectListing,
  pause: pauseListing,
  resume: resumeListing,
  remove: removeListing,
};

const DESTRUCTIVE: ListingAction[] = ["reject", "remove"];

// Approve takes no reason; the seller reads a rejection's, the others go to
// the audit log
const reasonKind = (action: ListingAction) =>
  action === "approve" ? null : action === "reject" ? "seller" : "audit";

// Asks for the reason (none to approve) and runs the action. Opened from a
// row menu or the drawer. `onDone` gets the action, so the caller can close
// the drawer or reload it
export default function ListingActionDialog({
  action,
  target,
  onOpenChange,
  onDone,
}: {
  // undefined: closed
  action: ListingAction | undefined;
  target: { id: number; title: string } | undefined;
  onOpenChange: (open: boolean) => void;
  onDone?: (action: ListingAction) => void;
}) {
  const t = useTranslations("Listings");
  const tCommon = useTranslations("Common");

  // Returns false on failure, so the dialog stays open to retry
  async function confirm(reason: string) {
    if (!action || !target) return false;

    const result = await RUN[action](target.id, reason);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t(`${action}.success`));
    onDone?.(action);
  }

  // Keeps the last action's text while the dialog animates out
  const [shown, setShown] = useState<ListingAction>(action ?? "approve");
  if (action && action !== shown) setShown(action);

  return (
    <ConfirmDialog
      open={action !== undefined}
      onOpenChange={onOpenChange}
      tone={DESTRUCTIVE.includes(shown) ? "destructive" : "default"}
      icon={LISTING_ACTION_ICONS[shown]}
      title={t(`${shown}.title`)}
      description={t(`${shown}.description`, { title: target?.title ?? "" })}
      confirmLabel={t(`${shown}.button`)}
      requireReason={reasonKind(shown) !== null}
      reasonText={
        reasonKind(shown) === "seller"
          ? { label: t("reasonLabel"), hint: t("reasonHint") }
          : undefined
      }
      onConfirm={confirm}
    />
  );
}
