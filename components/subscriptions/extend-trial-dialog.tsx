"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { CalendarPlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { ActionResult } from "@/lib/api/errors";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

// The API takes 1 to 90 days
const MIN_DAYS = 1;
const MAX_DAYS = 90;
const DEFAULT_DAYS = "7";

// Adds days to a free trial, with a reason for the audit log.
// subscriptions.edit. Opened from the Subscriptions table (by subscription)
// and the store drawer (by store): `run` calls the matching endpoint
export default function ExtendTrialDialog({
  name,
  open,
  onOpenChange,
  run,
  onDone,
}: {
  // The store, for the description
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  run: (
    days: number,
    reason: string,
  ) => Promise<ActionResult<{ message?: string }>>;
  onDone?: () => void;
}) {
  const t = useTranslations("Subscriptions.actions.extendTrial");
  const tCommon = useTranslations("Common");
  const id = useId();
  const daysId = `${id}-days`;

  const [days, setDays] = useState(DEFAULT_DAYS);
  const value = Number(days);
  const valid =
    Number.isInteger(value) && value >= MIN_DAYS && value <= MAX_DAYS;

  async function confirm(reason: string) {
    const result = await run(value, reason);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("success"));
    onDone?.();
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setDays(DEFAULT_DAYS);
      }}
      icon={CalendarPlusIcon}
      title={t("title")}
      description={t("description", { name })}
      confirmLabel={t("button")}
      confirmDisabled={!valid}
      onConfirm={confirm}
    >
      <LabeledField id={daysId} label={t("days")} required>
        <Input
          {...fieldA11yProps(daysId)}
          type="number"
          inputMode="numeric"
          min={MIN_DAYS}
          max={MAX_DAYS}
          step={1}
          dir="ltr"
          value={days}
          onChange={(event) => setDays(event.target.value)}
          className="bg-background tabular-nums"
        />
        <p className="text-xs text-muted-foreground">{t("daysHint")}</p>
      </LabeledField>
    </ConfirmDialog>
  );
}
