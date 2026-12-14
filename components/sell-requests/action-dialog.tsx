"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CheckIcon, XIcon, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  approveSellRequest,
  rejectSellRequest,
} from "@/lib/actions/sell-requests";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

export type SellRequestAction = "approve" | "reject";

export const SELL_REQUEST_ACTION_ICONS: Record<SellRequestAction, LucideIcon> =
  {
    approve: CheckIcon,
    reject: XIcon,
  };

export type ActionTarget = { id: number; name: string };

// Approves, or rejects with a reason the seller reads. Opened from a row
// menu or the drawer
export default function SellRequestActionDialog({
  action,
  target,
  onOpenChange,
  onDone,
}: {
  // undefined: closed
  action: SellRequestAction | undefined;
  target: ActionTarget | undefined;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations("SellRequests");
  const tCommon = useTranslations("Common");

  // Returns false on failure, so the dialog stays open to retry
  async function confirm(reason: string) {
    if (!action || !target) return false;

    const result =
      action === "approve"
        ? await approveSellRequest(target.id)
        : await rejectSellRequest(target.id, reason);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t(`${action}.success`));
    onDone?.();
  }

  // Keeps the last action's text while the dialog animates out
  const [shown, setShown] = useState<SellRequestAction>(action ?? "approve");
  if (action && action !== shown) setShown(action);

  return (
    <ConfirmDialog
      open={action !== undefined}
      onOpenChange={onOpenChange}
      tone={shown === "reject" ? "destructive" : "default"}
      icon={SELL_REQUEST_ACTION_ICONS[shown]}
      title={t(`${shown}.title`)}
      description={t(`${shown}.description`, { name: target?.name ?? "" })}
      confirmLabel={t(`${shown}.button`)}
      requireReason={shown === "reject"}
      reasonText={{ label: t("reasonLabel"), hint: t("reasonHint") }}
      onConfirm={confirm}
    />
  );
}
