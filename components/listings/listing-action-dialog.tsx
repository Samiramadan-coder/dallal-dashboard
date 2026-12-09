"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CheckIcon, XIcon, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { approveListing, rejectListing } from "@/lib/actions/listings";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

export type ListingAction = "approve" | "reject";

export const LISTING_ACTION_ICONS: Record<ListingAction, LucideIcon> = {
  approve: CheckIcon,
  reject: XIcon,
};

// Asks for the reason (none to approve) and runs the action. Opened from a
// row menu or the drawer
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
  onDone?: () => void;
}) {
  const t = useTranslations("Listings");
  const tCommon = useTranslations("Common");

  // Returns false on failure, so the dialog stays open to retry
  async function confirm(reason: string) {
    if (!action || !target) return false;

    const result =
      action === "approve"
        ? await approveListing(target.id)
        : await rejectListing(target.id, reason);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t(`${action}.success`));
    onDone?.();
  }

  // Keeps the last action's text while the dialog animates out
  const [shown, setShown] = useState<ListingAction>(action ?? "approve");
  if (action && action !== shown) setShown(action);

  return (
    <ConfirmDialog
      open={action !== undefined}
      onOpenChange={onOpenChange}
      tone={shown === "reject" ? "destructive" : "default"}
      icon={LISTING_ACTION_ICONS[shown]}
      title={t(`${shown}.title`)}
      description={t(`${shown}.description`, { title: target?.title ?? "" })}
      confirmLabel={t(`${shown}.button`)}
      requireReason={shown === "reject"}
      reasonText={
        shown === "reject"
          ? { label: t("reasonLabel"), hint: t("reasonHint") }
          : undefined
      }
      onConfirm={confirm}
    />
  );
}
