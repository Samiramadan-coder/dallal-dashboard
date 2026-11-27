"use client";

import { toast } from "sonner";
import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import NormalFormSelect from "@/components/form/select";
import Footer from "@/components/form/footer";
import Header from "@/components/form/header";
import { saveCountry } from "@/lib/actions/countries";
import { toFormData } from "@/lib/api/form-data";
import AddButton from "@/components/form/add-button";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useForm, SubmitHandler } from "react-hook-form";
import SingleFormImageUploader from "@/components/form/single-image-uploader";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import {
  COUNTRY_STATUSES,
  type Country,
  type CountrySettingsFormValues,
  countrySettingsSchema,
  isCountryStatus,
} from "@/types/countries";

type CreateEditProps = {
  country?: Country;
  // Defaults to the "Add country" button; null for a dialog opened only
  // through `open` (e.g. from the countries table's row menu)
  trigger?: React.ReactNode | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function CreateEdit({
  country,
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
              <Input
                {...register("code")}
                {...fieldA11yProps("code", errors.code)}
                type="text"
                dir="ltr"
                placeholder={t("Fields.Code.placeholder")}
                className="h-10 bg-background uppercase"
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
                  className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-sm text-muted-foreground"
                >
                  %
                </span>
              </div>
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
