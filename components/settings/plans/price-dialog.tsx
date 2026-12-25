"use client";

import { useId, useRef } from "react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type SubmitHandler } from "react-hook-form";
import z from "zod";

import { setPlanPrice } from "@/lib/actions/subscriptions";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { BillingCycle, Plan } from "@/types/subscriptions";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import Header from "@/components/form/header";
import Footer from "@/components/form/footer";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

// What the dialog edits: one price of one plan in one country
export type PriceTarget = {
  plan: Plan;
  country: Country;
  cycle: BillingCycle;
  // The current amount, when the price is set
  amount: number | null;
};

// An empty input comes through as NaN, which z.number() rejects
const schema = (t: (key: "required" | "invalid") => string) =>
  z.object({
    amount: z
      .number({ error: t("required") })
      .int(t("invalid"))
      .min(0, t("invalid")),
  });

type Values = z.infer<ReturnType<typeof schema>>;

// Sets a plan's monthly or yearly price in a country, in that country's
// currency. Mounted per target (key), so the form starts from its amount
export default function PriceDialog({
  target,
  open,
  onOpenChange,
}: {
  target: PriceTarget;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Settings.plansPricing.priceDialog");
  const tCycle = useTranslations("Subscriptions.cycles");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const id = useId();
  const form = useRef<HTMLFormElement>(null);

  const {
    register,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema((key) => t(`amount.${key}`))),
    defaultValues: { amount: target.amount ?? NaN },
  });

  const onSubmit: SubmitHandler<Values> = async ({ amount }) => {
    const result = await setPlanPrice(target.plan.id, {
      country_id: target.country.id,
      cycle: target.cycle,
      amount,
    });

    if (!result.ok) {
      const message = result.fieldErrors?.amount;
      if (message) setError("amount", { type: "server", message });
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
  const currency = target.country.currency ?? "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex flex-col gap-0 bg-card p-0 sm:max-w-md"
      >
        <Header
          title={t("title", {
            plan: target.plan.name[locale],
            cycle: tCycle(target.cycle),
          })}
          description={t("description", {
            country: target.country.name[locale],
          })}
        />

        <form
          ref={form}
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-3 px-5 py-5"
          noValidate
        >
          <LabeledField
            required
            id={amountId}
            label={
              currency
                ? t("amount.labelWithCurrency", { currency })
                : t("amount.label")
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
          <p className="text-xs text-muted-foreground">{t("hint")}</p>
        </form>

        <Footer form={form} loading={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
