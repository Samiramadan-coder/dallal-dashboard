"use client";

import { useState } from "react";
import { toast } from "sonner";
import { EyeIcon, EyeOffIcon, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { hideReview, unhideReview } from "@/lib/actions/reviews";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

export type ReviewAction = "hide" | "unhide";

export const REVIEW_ACTION_ICONS: Record<ReviewAction, LucideIcon> = {
  hide: EyeOffIcon,
  unhide: EyeIcon,
};

export type ReviewTarget = { id: number; name: string };

// Hides a review or shows it again. The API needs a reason for both
export default function ReviewActionDialog({
  action,
  target,
  onOpenChange,
}: {
  // undefined: closed
  action: ReviewAction | undefined;
  target: ReviewTarget | undefined;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Reviews");
  const tCommon = useTranslations("Common");

  // Returns false on failure, so the dialog stays open to retry
  async function confirm(reason: string) {
    if (!action || !target) return false;

    const run = action === "hide" ? hideReview : unhideReview;
    const result = await run(target.id, reason);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t(`${action}.success`));
  }

  // Keeps the last action's text while the dialog animates out
  const [shown, setShown] = useState<ReviewAction>(action ?? "hide");
  if (action && action !== shown) setShown(action);

  return (
    <ConfirmDialog
      open={action !== undefined}
      onOpenChange={onOpenChange}
      tone={shown === "hide" ? "destructive" : "default"}
      icon={REVIEW_ACTION_ICONS[shown]}
      title={t(`${shown}.title`)}
      description={t(`${shown}.description`, { name: target?.name ?? "" })}
      confirmLabel={t(`${shown}.button`)}
      onConfirm={confirm}
    />
  );
}
