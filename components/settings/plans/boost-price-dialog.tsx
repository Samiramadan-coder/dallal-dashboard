"use client";

import { useId, useRef } from "react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, type SubmitHandler } from "react-hook-form";
import z from "zod";

import { setBoostPrice } from "@/lib/actions/subscriptions";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { BoostKind, BoostPrice } from "@/types/subscriptions";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import Header from "@/components/form/header";
import Footer from "@/components/form/footer";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

// What the dialog edits: one boost kind in one country
export type BoostTarget = {
  country: Country;
  kind: BoostKind;
  // The current price, when set
  current: BoostPrice | undefined;
};

type Messages = (key: string) => string;

// An empty input comes through as NaN, which z.number() rejects. A bump
// has no duration
const schema = (t: Messages, bump: boolean) =>
  z.object({
    amount: z
      .number({ error: t("amount.required") })
      .int(t("amount.invalid"))
      .min(0, t("amount.invalid")),
    duration_days: bump
      ? z.any()
      : z
          .number({ error: t("days.required") })
          .int(t("days.invalid"))
          .min(1, t("days.invalid")),
    is_active: z.boolean(),
  });

type Values = { amount: number; duration_days: number; is_active: boolean };

// Sets what a bump, featured or pinned boost costs in a country, in that
// country's currency. Mounted per target (key), so the form starts from it
export default function BoostPriceDialog({
  target,
  open,
  onOpenChange,
}: {
  target: BoostTarget;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Settings.plansPricing.boost");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const id = useId();
  const form = useRef<HTMLFormElement>(null);

  const bump = target.kind === "bump";
  const kind = t(`kinds.${target.kind}`);

  const {
    register,
    control,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(
      schema((key) => t(`dialog.${key}` as Parameters<typeof t>[0]), bump),
    ),
    defaultValues: {
      amount: target.current?.amount.amount ?? NaN,
      duration_days: target.current?.duration_days ?? NaN,
      is_active: target.current?.is_active ?? true,
    },
  });

  const onSubmit: SubmitHandler<Values> = async (values) => {
    const result = await setBoostPrice({
      country_id: target.country.id,
      kind: target.kind,
      amount: values.amount,
      duration_days: bump ? null : values.duration_days,
      is_active: values.is_active,
    });

    if (!result.ok) {
      for (const field of ["amount", "duration_days"] as const) {
        const message = result.fieldErrors?.[field];
        if (message) setError(field, { type: "server", message });
      }
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }

    toast.success(result.data.message || tCommon("UpdatedSuccessfully"), {
      description: result.data.sync,
    });
    // The action's updateTag re-renders the page with the new price
    onOpenChange(false);
  };

  const amountId = `${id}-amount`;
  const daysId = `${id}-days`;
  const activeId = `${id}-active`;
  const currency = target.country.currency ?? "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex flex-col gap-0 bg-card p-0 sm:max-w-md"
      >
        <Header
          title={t("dialog.title", { kind })}
          description={t("dialog.description", {
            country: target.country.name[locale],
          })}
        />

        <form
          ref={form}
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-3 px-5 py-5"
          noValidate
        >
          <div className={bump ? undefined : "grid gap-3 sm:grid-cols-2"}>
            <LabeledField
              required
              id={amountId}
              label={
                currency
                  ? t("dialog.amount.labelWithCurrency", { currency })
                  : t("dialog.amount.label")
              }
              error={errors.amount}
            >
              <Input
                {...register("amount", { valueAsNumber: true })}
                {...fieldA11yProps(amountId, errors.amount)}
                autoFocus
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                dir="ltr"
                className="h-10 bg-background tabular-nums"
              />
            </LabeledField>

            {!bump && (
              <LabeledField
                required
                id={daysId}
                label={t("dialog.days.label")}
                error={errors.duration_days}
              >
                <Input
                  {...register("duration_days", { valueAsNumber: true })}
                  {...fieldA11yProps(daysId, errors.duration_days)}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  dir="ltr"
                  className="h-10 bg-background tabular-nums"
                />
              </LabeledField>
            )}
          </div>

          <Controller
            control={control}
            name="is_active"
            render={({ field }) => (
              <label
                htmlFor={activeId}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border p-3"
              >
                <span className="text-sm font-medium text-foreground">
                  {t("dialog.active")}
                </span>
                <Switch
                  id={activeId}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  onBlur={field.onBlur}
                  className="data-checked:bg-secondary"
                />
              </label>
            )}
          />
          <p className="text-xs text-muted-foreground">{t("hint")}</p>
        </form>

        <Footer form={form} loading={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
