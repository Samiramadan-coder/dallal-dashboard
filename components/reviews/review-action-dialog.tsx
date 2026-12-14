"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  EyeIcon,
  EyeOffIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { hideReview, unhideReview } from "@/lib/actions/reviews";
import { warnUser } from "@/lib/actions/users";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

export type ReviewAction = "hide" | "unhide" | "warn";

export const REVIEW_ACTION_ICONS: Record<ReviewAction, LucideIcon> = {
  hide: EyeOffIcon,
  unhide: EyeIcon,
  warn: TriangleAlertIcon,
};

const RUN = { hide: hideReview, unhide: unhideReview, warn: warnUser };

export type ReviewTarget = {
  // The review's id, or the reviewer's user id for "warn"
  id: number;
  name: string;
};

// Hides a review, shows it again or warns its writer. The API needs a reason
// for all three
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

    const result = await RUN[action](target.id, reason);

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
      tone={shown === "unhide" ? "default" : "destructive"}
      icon={REVIEW_ACTION_ICONS[shown]}
      title={t(`${shown}.title`)}
      description={t(`${shown}.description`, { name: target?.name ?? "" })}
      confirmLabel={t(`${shown}.button`)}
      // The warned user reads it
      reasonMin={shown === "warn" ? 3 : undefined}
      reasonText={
        shown === "warn"
          ? { label: t("warn.reasonLabel"), hint: t("warn.reasonHint") }
          : undefined
      }
      onConfirm={confirm}
    />
  );
}
