"use client";

import { useRef } from "react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type SubmitHandler } from "react-hook-form";
import { useLocale, useTranslations } from "next-intl";

import { createCampaign } from "@/lib/actions/site";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import {
  ALL_COUNTRIES,
  campaignSchema,
  type CampaignFormValues,
} from "@/types/site";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import Footer from "@/components/form/footer";
import Header from "@/components/form/header";
import NormalFormSelect from "@/components/form/select";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

const FIELDS = [
  "code",
  "name",
  "utm_source",
  "utm_medium",
  "country",
] as const;

// A new campaign code. Opened by the list, which unmounts it on close
export default function CampaignForm({
  countries,
  canPickAll,
  onClose,
}: {
  countries: Country[];
  // "Every country" is offered to all-country admins only
  canPickAll: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("Site.campaigns.form");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const form = useRef<HTMLFormElement>(null);

  const {
    control,
    register,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema((key) => t(key as never))),
    defaultValues: {
      code: "",
      name: "",
      utm_source: "",
      utm_medium: "",
      country: canPickAll ? ALL_COUNTRIES : (countries[0]?.code ?? ""),
    },
  });

  const onSubmit: SubmitHandler<CampaignFormValues> = async ({
    country,
    ...values
  }) => {
    const result = await createCampaign({
      ...values,
      ...(country === ALL_COUNTRIES ? {} : { country }),
    });

    if (!result.ok) {
      Object.entries(result.fieldErrors ?? {}).forEach(([field, message]) => {
        const key = FIELDS.find((name) => name === field);
        if (key) setError(key, { type: "server", message });
      });
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }

    toast.success(result.data.message || tCommon("CreatedSuccessfully"));
    onClose();
  };

  const text = (
    field: "code" | "name" | "utm_source" | "utm_medium",
    id: string,
    options: { placeholder: string; ltr?: boolean },
  ) => (
    <Input
      {...register(field)}
      {...fieldA11yProps(id, errors[field])}
      dir={options.ltr ? "ltr" : undefined}
      placeholder={options.placeholder}
      className="h-10 bg-background"
    />
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 bg-card p-0 sm:max-w-lg"
      >
        <Header title={t("title")} description={t("description")} />

        <form
          ref={form}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          <LabeledField
            required
            id="campaign-name"
            label={t("name.label")}
            error={errors.name}
          >
            {text("name", "campaign-name", {
              placeholder: t("name.placeholder"),
            })}
          </LabeledField>

          <LabeledField
            required
            id="campaign-code"
            label={t("code.label")}
            error={errors.code}
          >
            {text("code", "campaign-code", {
              placeholder: "ramadan25",
              ltr: true,
            })}
            <p className="text-xs text-muted-foreground">{t("code.hint")}</p>
          </LabeledField>

          <div className="grid gap-5 sm:grid-cols-2">
            <LabeledField
              required
              id="campaign-source"
              label={t("source.label")}
              error={errors.utm_source}
            >
              {text("utm_source", "campaign-source", {
                placeholder: "instagram",
                ltr: true,
              })}
            </LabeledField>

            <LabeledField
              required
              id="campaign-medium"
              label={t("medium.label")}
              error={errors.utm_medium}
            >
              {text("utm_medium", "campaign-medium", {
                placeholder: "social",
                ltr: true,
              })}
            </LabeledField>
          </div>

          <NormalFormSelect<CampaignFormValues>
            name="country"
            control={control}
            required
            label={t("country.label")}
            dir={locale === "ar" ? "rtl" : "ltr"}
            options={[
              ...(canPickAll
                ? [{ value: ALL_COUNTRIES, label: t("country.all") }]
                : []),
              ...countries.map((country) => ({
                value: country.code,
                label: country.name[locale],
              })),
            ]}
          />
        </form>

        <Footer form={form} loading={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
