"use client";

import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";

import { setPlanLimits } from "@/lib/actions/subscriptions";
import { dynamicMessages } from "@/lib/dynamic-messages";
import type { Locale } from "@/types/shared";
import {
  PLAN_LIMIT_FLAGS,
  type Plan,
  type PlanLimits,
} from "@/types/subscriptions";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import Header from "@/components/form/header";
import Footer from "@/components/form/footer";

export function isLimitFlag(key: string): boolean {
  return (PLAN_LIMIT_FLAGS as readonly string[]).includes(key);
}

// A limit as the form holds it: the input's text and whether it's unlimited
type Draft = { value: string; unlimited: boolean };

function toDrafts(limits: PlanLimits): Record<string, Draft> {
  return Object.fromEntries(
    Object.entries(limits).map(([key, value]) => [
      key,
      { value: value === null ? "" : String(value), unlimited: value === null },
    ]),
  );
}

// Every limit of a plan at once: counts with an "Unlimited" box (null),
// and the on/off features as switches (1/0). Mounted per plan (key), so it
// starts from the saved limits
export default function LimitsDialog({
  plan,
  open,
  onOpenChange,
}: {
  plan: Plan;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Settings.plansPricing");
  const tLimits = dynamicMessages(
    useTranslations("Settings.plansPricing.limits"),
  );
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const id = useId();
  const form = useRef<HTMLFormElement>(null);

  const [drafts, setDrafts] = useState(() => toDrafts(plan.limits));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const keys = Object.keys(plan.limits);
  const label = (key: string) => (tLimits.has(key) ? tLimits(key) : key);

  function change(key: string, next: Partial<Draft>) {
    setDrafts((current) => ({ ...current, [key]: { ...current[key], ...next } }));
    setErrors((current) => {
      const rest = { ...current };
      delete rest[key];
      return rest;
    });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    const limits: PlanLimits = {};
    const invalid: Record<string, string> = {};
    for (const key of keys) {
      const { value, unlimited } = drafts[key];
      if (unlimited) {
        limits[key] = null;
        continue;
      }
      const number = Number(value);
      if (value.trim() === "" || !Number.isInteger(number) || number < 0) {
        invalid[key] = t("limitsDialog.invalid");
        continue;
      }
      limits[key] = number;
    }

    if (Object.keys(invalid).length > 0) {
      setErrors(invalid);
      return;
    }

    setPending(true);
    try {
      const result = await setPlanLimits(plan.id, limits);
      if (!result.ok) {
        // Laravel keys them "limits.branches"
        setErrors(
          Object.fromEntries(
            Object.entries(result.fieldErrors ?? {}).map(([field, message]) => [
              field.replace(/^limits\./, ""),
              message,
            ]),
          ),
        );
        toast.error(result.message || tCommon("ErrorOccurred"));
        return;
      }
      toast.success(result.data.message || tCommon("UpdatedSuccessfully"));
      onOpenChange(false);
    } finally {
      setPending(false);
    }
  }

  const counts = keys.filter((key) => !isLimitFlag(key));
  const flags = keys.filter(isLimitFlag);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 bg-card p-0 sm:max-w-2xl"
      >
        <Header
          title={t("limitsDialog.title", { plan: plan.name[locale] })}
          description={t("limitsDialog.description")}
        />

        <form
          ref={form}
          onSubmit={submit}
          noValidate
          className="flex-1 space-y-6 overflow-y-auto px-5 py-5"
        >
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {counts.map((key) => {
              const inputId = `${id}-${key}`;
              const draft = drafts[key];
              const error = errors[key];
              return (
                <div key={key} className="flex flex-col gap-2">
                  <Label htmlFor={inputId} className="text-sm font-medium">
                    {label(key)}
                  </Label>
                  <div className="flex items-center gap-3">
                    <Input
                      id={inputId}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      dir="ltr"
                      value={draft.unlimited ? "" : draft.value}
                      placeholder={draft.unlimited ? "∞" : undefined}
                      disabled={draft.unlimited || pending}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${inputId}-error` : undefined}
                      onChange={(event) =>
                        change(key, { value: event.target.value })
                      }
                      className="h-10 w-28 bg-background tabular-nums"
                    />
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Checkbox
                        checked={draft.unlimited}
                        disabled={pending}
                        onCheckedChange={(checked) =>
                          change(key, { unlimited: checked === true })
                        }
                      />
                      {t("unlimited")}
                    </label>
                  </div>
                  {error && (
                    <FieldError id={`${inputId}-error`}>{error}</FieldError>
                  )}
                </div>
              );
            })}
          </div>

          {flags.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-border pt-5">
              {flags.map((key) => {
                const switchId = `${id}-${key}`;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-4"
                  >
                    <Label htmlFor={switchId} className="text-sm font-medium">
                      {label(key)}
                    </Label>
                    <Switch
                      id={switchId}
                      checked={drafts[key].value === "1"}
                      disabled={pending}
                      onCheckedChange={(checked) =>
                        change(key, {
                          value: checked ? "1" : "0",
                          unlimited: false,
                        })
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}
        </form>

        <Footer form={form} loading={pending} />
      </DialogContent>
    </Dialog>
  );
}
