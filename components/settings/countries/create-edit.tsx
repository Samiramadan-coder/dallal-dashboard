"use client";

import {
  COUNTRY_STATUSES,
  type Country,
  type CountrySettingsFormValues,
  countrySettingsSchema,
  isCountryStatus,
  type PriceSourceOption,
} from "@/types/countries";

import { toast } from "sonner";
import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import Footer from "@/components/form/footer";
import Header from "@/components/form/header";
import { toFormData } from "@/lib/api/form-data";
import AddButton from "@/components/form/add-button";
import { saveCountry } from "@/lib/actions/countries";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import NormalFormSelect from "@/components/form/select";
import { useForm, SubmitHandler } from "react-hook-form";
import SingleFormImageUploader from "@/components/form/single-image-uploader";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

type CreateEditProps = {
  country?: Country;
  // Choices for the gold price source; the field is hidden when empty
  // (the admin can't read GET /metal-sources)
  priceSources?: PriceSourceOption[];
  // Defaults to the "Add country" button; null for a dialog opened only
  // through `open` (e.g. from the countries table's row menu)
  trigger?: React.ReactNode | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function CreateEdit({
  country,
  priceSources = [],
  trigger,
  open: controlledOpen,
  onOpenChange,
}: CreateEditProps) {
  const locale = useLocale();
  const t = useTranslations("Countries");
  const tCommon = useTranslations("Common");
  const form = useRef<HTMLFormElement>(null);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  const isEdit = Boolean(country);

  const {
    control,
    register,
    reset,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CountrySettingsFormValues>({
    resolver: zodResolver(countrySettingsSchema((key) => t(key as never))),
    defaultValues: {
      flag: country?.flag ?? "",
      code: country?.code ?? "",
      // Number(): the API may send decimals as strings
      vat_rate: country?.vat_rate == null ? NaN : Number(country.vat_rate),
      currency: country?.currency ?? "",
      rounding_step:
        country?.rounding_step == null ? NaN : Number(country.rounding_step),
      gold_price_source_id: country?.gold_price_source_id ?? null,
      sort: country?.sort ?? NaN,
      name: country?.name ?? { en: "", ar: "" },
      // A new country waits for its launch; an unknown API status must
      // be picked again
      status: country
        ? isCountryStatus(country.status)
          ? country.status
          : undefined
        : "coming_soon",
    },
  });

  const onSubmit: SubmitHandler<CountrySettingsFormValues> = async ({
    flag,
    ...data
  }) => {
    // name → name[en] / name[ar], is_active → 1 / 0. is_active still goes
    // along, following the status, for an API that reads it
    const result = await saveCountry(
      toFormData({
        ...data,
        currency: data.currency.toUpperCase(),
        is_active: data.status !== "disabled",
        // Only a newly picked file is uploaded; the current flag (its URL)
        // stays as it is
        ...(flag instanceof Blob ? { flag } : {}),
      }),
      country?.id,
    );

    if (!result.ok) {
      // Laravel keys like "name.en" are what setError expects
      Object.entries(result.fieldErrors ?? {}).forEach(([field, message]) => {
        setError(field as keyof CountrySettingsFormValues, {
          type: "server",
          message,
        });
      });
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }

    toast.success(
      result.data.message ||
        tCommon(isEdit ? "UpdatedSuccessfully" : "CreatedSuccessfully"),
    );
    // Keep edited values; start a fresh form after adding
    if (!isEdit) reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger === null ? null : trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <AddButton label={t("AddCountry")} />
      )}

      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 bg-card p-0 sm:max-w-xl"
      >
        <Header
          title={isEdit ? t("EditCountry") : t("AddCountry")}
          description={
            isEdit ? t("EditCountryDescription") : t("AddCountryDescription")
          }
        />

        <form
          ref={form}
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          <SingleFormImageUploader
            control={control}
            name="flag"
            label={t("Fields.Flag.label")}
            hint={t("Fields.Flag.hint")}
            required
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <LabeledField
              required
              id="name-en"
              label={t("Fields.Name.labelEn")}
              error={errors.name?.en}
            >
              <Input
                {...register("name.en")}
                {...fieldA11yProps("name-en", errors.name?.en)}
                type="text"
                dir="ltr"
                placeholder={t("Fields.Name.placeholderEn")}
                className="h-10 bg-background font-inter"
              />
            </LabeledField>

            <LabeledField
              required
              id="name-ar"
              label={t("Fields.Name.labelAr")}
              error={errors.name?.ar}
            >
              <Input
                {...register("name.ar")}
                {...fieldA11yProps("name-ar", errors.name?.ar)}
                type="text"
                dir="rtl"
                placeholder={t("Fields.Name.placeholderAr")}
                className="h-10 bg-background font-cairo"
              />
            </LabeledField>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <LabeledField
              required
              id="code"
              label={t("Fields.Code.label")}
              error={errors.code}
            >
              {/* Fixed once the country exists: its dial code and
                  everything keyed on it come from the code */}
              <Input
                {...register("code")}
                {...fieldA11yProps("code", errors.code)}
                type="text"
                dir="ltr"
                readOnly={isEdit}
                placeholder={t("Fields.Code.placeholder")}
                className="h-10 bg-background uppercase read-only:cursor-not-allowed read-only:bg-muted read-only:text-muted-foreground"
              />
            </LabeledField>

            <LabeledField
              required
              id="vat-rate"
              label={t("Fields.Vat.label")}
              error={errors.vat_rate}
            >
              <div className="relative">
                <Input
                  {...register("vat_rate", { valueAsNumber: true })}
                  {...fieldA11yProps("vat-rate", errors.vat_rate)}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step="any"
                  dir="ltr"
                  placeholder={t("Fields.Vat.placeholder")}
                  className="h-10 bg-background pe-8 tabular-nums"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 inset-e-3 flex items-center text-sm text-muted-foreground"
                >
                  %
                </span>
              </div>
            </LabeledField>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <LabeledField
              required
              id="currency"
              label={t("Fields.Currency.label")}
              error={errors.currency}
            >
              <Input
                {...register("currency")}
                {...fieldA11yProps("currency", errors.currency)}
                type="text"
                dir="ltr"
                maxLength={3}
                placeholder={t("Fields.Currency.placeholder")}
                className="h-10 bg-background uppercase"
              />
            </LabeledField>

            <LabeledField
              required
              id="rounding-step"
              label={t("Fields.Rounding.label")}
              tip={t("Fields.Rounding.hint")}
              error={errors.rounding_step}
            >
              <Input
                {...register("rounding_step", { valueAsNumber: true })}
                {...fieldA11yProps("rounding-step", errors.rounding_step)}
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                dir="ltr"
                placeholder={t("Fields.Rounding.placeholder")}
                className="h-10 bg-background tabular-nums"
              />
            </LabeledField>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {priceSources.length > 0 && (
              <NormalFormSelect<CountrySettingsFormValues>
                name="gold_price_source_id"
                control={control}
                label={t("Fields.PriceSource.label")}
                placeholder={t("Fields.PriceSource.placeholder")}
                dir={locale === "ar" ? "rtl" : "ltr"}
                options={priceSources.map((source) => ({
                  value: source.id,
                  label: `${source.country} · ${source.name}`,
                }))}
              />
            )}

            <LabeledField
              required
              id="sort"
              label={t("Fields.Sort.label")}
              error={errors.sort}
            >
              <Input
                {...register("sort", { valueAsNumber: true })}
                {...fieldA11yProps("sort", errors.sort)}
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                dir="ltr"
                placeholder={t("Fields.Sort.placeholder")}
                className="h-10 bg-background tabular-nums"
              />
            </LabeledField>
          </div>

          <NormalFormSelect<CountrySettingsFormValues>
            name="status"
            control={control}
            required
            label={t("Fields.Status.label")}
            placeholder={t("Fields.Status.placeholder")}
            dir={locale === "ar" ? "rtl" : "ltr"}
            options={COUNTRY_STATUSES.map((status) => ({
              value: status,
              label: tCommon(`status.${status}`),
            }))}
          />
        </form>

        <Footer form={form} loading={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
