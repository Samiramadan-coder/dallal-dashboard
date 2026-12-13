"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { ArrowLeftRightIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { changePlan } from "@/lib/actions/subscriptions";
import type { Locale } from "@/types/shared";
import {
  BILLING_CYCLES,
  type BillingCycle,
  type ChangeWhen,
  type Plan,
  type SubscriptionRow,
} from "@/types/subscriptions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { LabeledField } from "@/components/form/labeled-field";
import WhenField from "./when-field";

function isCycle(value: string | null): value is BillingCycle {
  return (BILLING_CYCLES as readonly string[]).includes(value ?? "");
}

// Moves a subscription to another plan or cycle, now or at the renewal.
// Mounted per subscription (key), so it starts from its plan and cycle
export default function ChangePlanDialog({
  subscription,
  name,
  plans,
  open,
  onOpenChange,
}: {
  subscription: SubscriptionRow;
  // The store, for the description
  name: string;
  plans: Plan[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Subscriptions.actions.changePlan");
  const tCycle = useTranslations("Subscriptions.cycles");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const id = useId();

  const active = subscription.status === "active";
  const choices = plans.filter((plan) => plan.is_active);

  const [plan, setPlan] = useState<string>();
  const [cycle, setCycle] = useState<BillingCycle>(
    isCycle(subscription.cycle) ? subscription.cycle : "monthly",
  );
  const [when, setWhen] = useState<ChangeWhen>(active ? "period_end" : "now");

  // The same plan and cycle is no change (the API answers same_plan)
  const unchanged = plan === subscription.plan && cycle === subscription.cycle;

  async function confirm(reason: string) {
    if (!plan) return false;
    const result = await changePlan(subscription.id, {
      plan,
      cycle,
      when,
      reason,
    });
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("success"));
  }

  const planId = `${id}-plan`;
  const cycleId = `${id}-cycle`;
  const chosen = choices.find((item) => item.key === plan);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={ArrowLeftRightIcon}
      title={t("title")}
      description={t("description", { name })}
      confirmLabel={t("button")}
      confirmDisabled={!plan || unchanged}
      onConfirm={confirm}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <LabeledField id={planId} label={t("plan")} required>
          <Select value={plan} onValueChange={setPlan}>
            <SelectTrigger id={planId} className="w-full bg-background">
              <SelectValue placeholder={t("choosePlan")}>
                {chosen?.name[locale]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {choices.map((item) => (
                <SelectItem key={item.key} value={item.key}>
                  {item.name[locale]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabeledField>

        <LabeledField id={cycleId} label={t("cycle")} required>
          <Select
            value={cycle}
            onValueChange={(v) => setCycle(v as BillingCycle)}
          >
            <SelectTrigger id={cycleId} className="w-full bg-background">
              <SelectValue>{tCycle(cycle)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {BILLING_CYCLES.map((item) => (
                <SelectItem key={item} value={item}>
                  {tCycle(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabeledField>
      </div>

      <WhenField
        value={when}
        onChange={setWhen}
        allowPeriodEnd={active}
        hints={{ now: t("nowHint"), period_end: t("periodEndHint") }}
      />
    </ConfirmDialog>
  );
}
