"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  SOURCE_TYPES,
  metalSourceSchema,
  type MetalSourceFormValues,
  type MetalSourceRow,
  type SourceType,
} from "@/types/metal-prices";

import { toast } from "sonner";
import { useRef } from "react";
import { parseGradeKey } from "@/constants/metal-prices";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Header from "@/components/form/header";
import Footer from "@/components/form/footer";
import { useLocale, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { updateMetalSource } from "@/lib/actions/metal-prices";
import {
  Controller,
  useForm,
  useWatch,
  type SubmitHandler,
} from "react-hook-form";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

// Edits one country's price source and the margin on each grade it
// prices. Opened from the margins table's row menu; a new opening is a new
// mount, so the form always starts from the row
export default function EditSource({
  source,
  open,
  onOpenChange,
}: {
  source: MetalSourceRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("MetalPrices.marginHours.editSource");
  const tGrade = useTranslations("MetalPrices.marginHours");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  const form = useRef<HTMLFormElement>(null);
  const grades = Object.keys(source.margins);
  // "د.إ" / "AED": margins are an amount per gram in this currency
  const currencySymbol =
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: source.country.currency,
      currencyDisplay: "narrowSymbol",
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ??
    source.country.currency;

  const {
    control,
    register,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MetalSourceFormValues>({
    resolver: zodResolver(metalSourceSchema((key) => t(key as never))),
    defaultValues: {
      // A type the form doesn't know yet starts on "global"
      type: SOURCE_TYPES.includes(source.type as SourceType)
        ? (source.type as SourceType)
        : "global",
      reference_name: source.reference_name ?? "",
      margins: { ...source.margins },
      reason: "",
    },
  });

  const type = useWatch({ control, name: "type" });

  const onSubmit: SubmitHandler<MetalSourceFormValues> = async (values) => {
    const result = await updateMetalSource({
      country_id: source.country.id,
      type: values.type,
      ...(values.type === "local_reference" && {
        reference_name: values.reference_name,
      }),
      margins: values.margins,
      reason: values.reason,
    });

    if (!result.ok) {
      // Laravel keys margin errors "margins.gold_24"
      Object.entries(result.fieldErrors ?? {}).forEach(([field, message]) => {
        if (
          field === "type" ||
          field === "reference_name" ||
          field === "reason"
        ) {
          setError(field, { type: "server", message });
        }
        const [, grade] = field.match(/^margins\.(.+)$/) ?? [];
        if (grade && grades.includes(grade)) {
          setError(`margins.${grade}`, { type: "server", message });
        }
      });
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }

    toast.success(result.data.message || t("success"));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 bg-card p-0 sm:max-w-lg"
      >
        <Header
          title={t("title", { country: source.country.name })}
          description={t("description")}
        />

        <form
          ref={form}
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          <Controller
            control={control}
            name="type"
            render={({ field, fieldState }) => (
              <LabeledField
                required
                id="source-type"
                label={t("fields.type.label")}
                error={fieldState.error}
              >
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    {...fieldA11yProps("source-type", fieldState.error)}
                    onBlur={field.onBlur}
                    className="h-10 w-full bg-background"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SOURCE_TYPES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {t(`fields.type.options.${option}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </LabeledField>
            )}
          />

          {type === "local_reference" && (
            <LabeledField
              required
              id="source-reference"
              label={t("fields.reference.label")}
              error={errors.reference_name}
            >
              <Input
                {...register("reference_name")}
                {...fieldA11yProps("source-reference", errors.reference_name)}
                maxLength={120}
                placeholder={t("fields.reference.placeholder")}
                className="h-10 bg-background"
              />
              <p className="text-xs text-muted-foreground">
                {t("fields.reference.hint")}
              </p>
            </LabeledField>
          )}

          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-semibold text-foreground">
              {t("fields.margin.legend")}
            </legend>
            <div className="grid items-start gap-4 sm:grid-cols-2">
              {grades.map((key) => {
                const id = `source-margin-${key}`;
                const error = errors.margins?.[key];
                return (
                  <LabeledField
                    key={key}
                    required
                    id={id}
                    label={t("fields.margin.label", {
                      grade: tGrade("grade", parseGradeKey(key)),
                      currency: currencySymbol,
                    })}
                    error={error}
                  >
                    <Input
                      {...register(`margins.${key}`, { valueAsNumber: true })}
                      {...fieldA11yProps(id, error)}
                      type="number"
                      step="any"
                      min={0}
                      dir="ltr"
                      className="h-10 bg-background tabular-nums"
                    />
                  </LabeledField>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("fields.margin.hint")}
            </p>
          </fieldset>

          <LabeledField
            required
            id="source-reason"
            label={t("fields.reason.label")}
            error={errors.reason}
          >
            <Textarea
              {...register("reason")}
              {...fieldA11yProps("source-reason", errors.reason)}
              placeholder={t("fields.reason.placeholder")}
              className="min-h-20 bg-background"
            />
            <p className="text-xs text-muted-foreground">
              {t("fields.reason.hint")}
            </p>
          </LabeledField>
        </form>

        <Footer form={form} loading={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
