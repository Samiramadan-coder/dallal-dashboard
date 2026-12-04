"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import {
  BanIcon,
  ClockIcon,
  TriangleAlertIcon,
  UndoIcon,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import {
  banUser,
  liftUserSanction,
  suspendUser,
  warnUser,
} from "@/lib/actions/users";
import { Input } from "@/components/ui/input";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { SUSPEND_MAX_DAYS, SUSPEND_MIN_DAYS, type Sanction } from "./sanctions";

export const SANCTION_ICONS: Record<Sanction, LucideIcon> = {
  warn: TriangleAlertIcon,
  suspend: ClockIcon,
  ban: BanIcon,
  lift: UndoIcon,
};

const DEFAULT_DAYS = 7;

// Asks for the reason (and, for a suspension, the days) and applies the
// sanction. Opened from a row menu or the drawer's footer
export default function SanctionDialog({
  sanction,
  user,
  onOpenChange,
  onDone,
}: {
  // undefined: closed
  sanction: Sanction | undefined;
  user: { id: number; name: string } | undefined;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations("Users");
  const tCommon = useTranslations("Common");
  const daysId = `${useId()}-days`;
  const [days, setDays] = useState(String(DEFAULT_DAYS));

  const parsedDays = Number(days);
  const daysValid =
    Number.isInteger(parsedDays) &&
    parsedDays >= SUSPEND_MIN_DAYS &&
    parsedDays <= SUSPEND_MAX_DAYS;
  const daysError = daysValid
    ? undefined
    : {
        type: "range",
        message: t("suspend.daysRange", {
          min: SUSPEND_MIN_DAYS,
          max: SUSPEND_MAX_DAYS,
        }),
      };

  // Returns false on failure, so the dialog stays open to retry
  async function confirm(reason: string) {
    if (!sanction || !user) return false;

    const result =
      sanction === "warn"
        ? await warnUser(user.id, reason)
        : sanction === "suspend"
          ? await suspendUser(user.id, parsedDays, reason)
          : sanction === "ban"
            ? await banUser(user.id, reason)
            : await liftUserSanction(user.id, reason);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t(`${sanction}.success`));
    setDays(String(DEFAULT_DAYS));
    onDone?.();
  }

  const name = user?.name ?? "";
  // Keeps the last sanction's text while the dialog animates out
  const [shown, setShown] = useState<Sanction>(sanction ?? "warn");
  if (sanction && sanction !== shown) setShown(sanction);

  return (
    <ConfirmDialog
      open={sanction !== undefined}
      onOpenChange={onOpenChange}
      tone={shown === "lift" ? "default" : "destructive"}
      icon={SANCTION_ICONS[shown]}
      title={t(`${shown}.title`)}
      description={t(`${shown}.description`, { name })}
      confirmLabel={t(`${shown}.button`)}
      confirmDisabled={shown === "suspend" && !daysValid}
      onConfirm={confirm}
    >
      {shown === "suspend" && (
        <LabeledField
          id={daysId}
          label={t("suspend.days")}
          required
          error={daysError}
        >
          <Input
            {...fieldA11yProps(daysId, daysError)}
            type="number"
            inputMode="numeric"
            min={SUSPEND_MIN_DAYS}
            max={SUSPEND_MAX_DAYS}
            step={1}
            value={days}
            onChange={(event) => setDays(event.target.value)}
            className="bg-background tabular-nums"
          />
        </LabeledField>
      )}
    </ConfirmDialog>
  );
}
