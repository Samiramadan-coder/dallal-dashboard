"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import {
  CheckIcon,
  CircleOffIcon,
  TimerResetIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import {
  approveSellRequest,
  closeSellRequest,
  extendSellRequest,
  rejectSellRequest,
} from "@/lib/actions/sell-requests";
import { Input } from "@/components/ui/input";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

export type SellRequestAction = "approve" | "reject" | "extend" | "close";

export const SELL_REQUEST_ACTION_ICONS: Record<SellRequestAction, LucideIcon> =
  {
    approve: CheckIcon,
    reject: XIcon,
    extend: TimerResetIcon,
    close: CircleOffIcon,
  };

// POST /sell-requests/{id}/extend takes 1–168 hours
export const EXTEND_MIN_HOURS = 1;
export const EXTEND_MAX_HOURS = 168;
const DEFAULT_HOURS = 24;

export type ActionTarget = { id: number; name: string };

// Approves, rejects (the seller reads the reason), extends or closes (the
// seller and the deal's store read the reason). Opened from a row menu or
// the drawer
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
  onDone?: (action: SellRequestAction) => void;
}) {
  const t = useTranslations("SellRequests");
  const tCommon = useTranslations("Common");
  const hoursId = `${useId()}-hours`;
  const [hours, setHours] = useState(String(DEFAULT_HOURS));

  const parsedHours = Number(hours);
  const hoursValid =
    Number.isInteger(parsedHours) &&
    parsedHours >= EXTEND_MIN_HOURS &&
    parsedHours <= EXTEND_MAX_HOURS;

  // Returns false on failure, so the dialog stays open to retry
  async function confirm(reason: string) {
    if (!action || !target) return false;

    const result =
      action === "approve"
        ? await approveSellRequest(target.id)
        : action === "reject"
          ? await rejectSellRequest(target.id, reason)
          : action === "extend"
            ? await extendSellRequest(target.id, parsedHours, reason)
            : await closeSellRequest(target.id, reason);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t(`${action}.success`));
    setHours(String(DEFAULT_HOURS));
    onDone?.(action);
  }

  // Keeps the last action's text while the dialog animates out
  const [shown, setShown] = useState<SellRequestAction>(action ?? "approve");
  if (action && action !== shown) setShown(action);

  const hoursError = hoursValid
    ? undefined
    : {
        type: "range",
        message: t("extend.hoursRange", {
          min: EXTEND_MIN_HOURS,
          max: EXTEND_MAX_HOURS,
        }),
      };

  return (
    <ConfirmDialog
      open={action !== undefined}
      onOpenChange={onOpenChange}
      tone={shown === "reject" || shown === "close" ? "destructive" : "default"}
      icon={SELL_REQUEST_ACTION_ICONS[shown]}
      title={t(`${shown}.title`)}
      description={t(`${shown}.description`, { name: target?.name ?? "" })}
      confirmLabel={t(`${shown}.button`)}
      confirmDisabled={shown === "extend" && !hoursValid}
      requireReason={shown !== "approve"}
      reasonText={
        shown === "reject"
          ? { label: t("reasonLabel"), hint: t("reasonHint") }
          : shown === "close"
            ? { label: t("close.reasonLabel"), hint: t("close.reasonHint") }
            : shown === "extend"
              ? { label: t("extend.reasonLabel"), hint: t("extend.reasonHint") }
              : undefined
      }
      onConfirm={confirm}
    >
      {shown === "extend" && (
        <LabeledField
          id={hoursId}
          label={t("extend.hours")}
          required
          error={hoursError}
        >
          <Input
            {...fieldA11yProps(hoursId, hoursError)}
            type="number"
            inputMode="numeric"
            min={EXTEND_MIN_HOURS}
            max={EXTEND_MAX_HOURS}
            step={1}
            value={hours}
            onChange={(event) => setHours(event.target.value)}
            className="bg-background tabular-nums"
          />
        </LabeledField>
      )}
    </ConfirmDialog>
  );
}
