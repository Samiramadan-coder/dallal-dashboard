"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  CheckIcon,
  CirclePauseIcon,
  CirclePlayIcon,
  EyeIcon,
  EyeOffIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import {
  approveBranch,
  makeStoreAvailable,
  makeStoreUnavailable,
  rejectBranch,
  suspendStore,
  unsuspendStore,
} from "@/lib/actions/stores";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

// suspend / unsuspend and unavailable / available act on a store, approve /
// reject on one of its branches
export type StoreAction =
  "suspend" | "unsuspend" | "unavailable" | "available" | "approve" | "reject";

export const STORE_ACTION_ICONS: Record<StoreAction, LucideIcon> = {
  suspend: CirclePauseIcon,
  unsuspend: CirclePlayIcon,
  unavailable: EyeOffIcon,
  available: EyeIcon,
  approve: CheckIcon,
  reject: XIcon,
};

const DESTRUCTIVE: StoreAction[] = ["suspend", "unavailable", "reject"];

// What each action calls; approve takes no reason
const RUN: Record<
  StoreAction,
  (id: number, reason: string) => ReturnType<typeof suspendStore>
> = {
  suspend: suspendStore,
  unsuspend: unsuspendStore,
  unavailable: makeStoreUnavailable,
  available: makeStoreAvailable,
  approve: (id) => approveBranch(id),
  reject: rejectBranch,
};

// Asks for the reason (none to approve a branch) and runs the action.
// Opened from a row menu or the drawer
export default function StoreActionDialog({
  action,
  target,
  onOpenChange,
  onDone,
}: {
  // undefined: closed
  action: StoreAction | undefined;
  // The store, or the branch for approve / reject
  target: { id: number; name: string } | undefined;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations("Stores");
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
    onDone?.();
  }

  // Keeps the last action's text while the dialog animates out
  const [shown, setShown] = useState<StoreAction>(action ?? "suspend");
  if (action && action !== shown) setShown(action);

  return (
    <ConfirmDialog
      open={action !== undefined}
      onOpenChange={onOpenChange}
      tone={DESTRUCTIVE.includes(shown) ? "destructive" : "default"}
      icon={STORE_ACTION_ICONS[shown]}
      title={t(`${shown}.title`)}
      description={t(`${shown}.description`, { name: target?.name ?? "" })}
      confirmLabel={t(`${shown}.button`)}
      requireReason={shown !== "approve"}
      reasonText={
        shown === "suspend" || shown === "unavailable" || shown === "reject"
          ? { label: t("reasonLabel"), hint: t("reasonHint") }
          : undefined
      }
      onConfirm={confirm}
    />
  );
}
