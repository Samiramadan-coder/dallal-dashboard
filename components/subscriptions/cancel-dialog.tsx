"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BanIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { cancelSubscription } from "@/lib/actions/subscriptions";
import type { ChangeWhen, SubscriptionRow } from "@/types/subscriptions";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import WhenField from "./when-field";

// Ends a subscription now (the store becomes unavailable) or at the end of
// the paid period. Mounted per subscription (key)
export default function CancelDialog({
  subscription,
  name,
  open,
  onOpenChange,
}: {
  subscription: SubscriptionRow;
  // The store, for the description
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Subscriptions.actions.cancel");
  const tCommon = useTranslations("Common");

  const active = subscription.status === "active";
  const [when, setWhen] = useState<ChangeWhen>(active ? "period_end" : "now");

  async function confirm(reason: string) {
    const result = await cancelSubscription(subscription.id, { when, reason });
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("success"));
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      tone="destructive"
      icon={BanIcon}
      title={t("title")}
      description={t("description", { name })}
      confirmLabel={t("button")}
      onConfirm={confirm}
    >
      <WhenField
        value={when}
        onChange={setWhen}
        allowPeriodEnd={active}
        hints={{ now: t("nowHint"), period_end: t("periodEndHint") }}
      />
    </ConfirmDialog>
  );
}
