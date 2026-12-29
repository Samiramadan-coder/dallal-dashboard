"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";

import type { ChangeWhen } from "@/types/subscriptions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LabeledField } from "@/components/form/labeled-field";

// "Now" or "At the end of the period", with what that means under it.
// period_end is offered for an active (paid) plan only: the API refuses it
// otherwise (not_active)
export default function WhenField({
  value,
  onChange,
  allowPeriodEnd,
  hints,
}: {
  value: ChangeWhen;
  onChange: (value: ChangeWhen) => void;
  allowPeriodEnd: boolean;
  hints: Record<ChangeWhen, string>;
}) {
  const t = useTranslations("Subscriptions.actions.when");
  const id = `${useId()}-when`;
  const options: ChangeWhen[] = allowPeriodEnd
    ? ["now", "period_end"]
    : ["now"];

  return (
    <LabeledField id={id} label={t("label")} required>
      <Select value={value} onValueChange={(v) => onChange(v as ChangeWhen)}>
        <SelectTrigger id={id} className="w-full bg-background">
          <SelectValue>{t(value)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {t(option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">{hints[value]}</p>
    </LabeledField>
  );
}
