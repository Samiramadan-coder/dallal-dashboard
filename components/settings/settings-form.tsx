"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Controller, useForm, type SubmitHandler } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import { updateSettings } from "@/lib/actions/settings";
import type { PlatformSetting } from "@/types/settings";

type FormValues = Record<string, number | boolean>;

export type SettingsSection = {
  key: string;
  title: string;
  description: string;
  settings: PlatformSetting[];
};

// One country's values for one settings group, as cards of fields: numbers
// with their unit, and switches for on/off rules. Remount it per country
// (`key`) so values never carry over
export default function SettingsForm({
  country,
  sections,
  canEdit,
}: {
  country: string;
  sections: SettingsSection[];
  canEdit: boolean;
}) {
  const t = useTranslations("Settings.form");
  const tCommon = useTranslations("Common");

  const settings = sections.flatMap((section) => section.settings);

  const {
    control,
    register,
    reset,
    setValue,
    getValues,
    setError,
    handleSubmit,
    formState: { errors, dirtyFields, isDirty, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: Object.fromEntries(
      settings.map((setting) => [setting.key, setting.value]),
    ),
  });

  // Keys the admin sent back to the every-country value. Saved as null,
  // which removes the country's own value, unless edited again since
  const [backToGlobal, setBackToGlobal] = useState<Set<string>>(new Set());

  const applyGlobal = (setting: PlatformSetting) => {
    setValue(setting.key, setting.global_value, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setBackToGlobal((keys) => new Set(keys).add(setting.key));
  };

  const onSubmit: SubmitHandler<FormValues> = async (values) => {
    const byKey = new Map(settings.map((setting) => [setting.key, setting]));
    // Only what changed, so untouched keys don't become country overrides
    const changed = Object.fromEntries(
      [...new Set([...Object.keys(dirtyFields), ...backToGlobal])].map(
        (key) => [
          key,
          backToGlobal.has(key) && values[key] === byKey.get(key)?.global_value
            ? null
            : values[key],
        ],
      ),
    );

    const result = await updateSettings(country, changed);

    if (!result.ok) {
      // Laravel names them "values.offer_validity_hours"
      Object.entries(result.fieldErrors ?? {}).forEach(([field, message]) => {
        const key = field.replace(/^values\./, "");
        if (key in values) setError(key, { type: "server", message });
      });
      toast.error(result.message || tCommon("UpdateFailed"));
      return;
    }

    toast.success(result.data.message || tCommon("UpdatedSuccessfully"));
    setBackToGlobal(new Set());
    reset(values);
  };

  // Shown when the country has a value of its own, even one equal to the
  // every-country value: it doesn't follow later changes to that one
  const globalHint = (setting: PlatformSetting, unit: string | null) => {
    if (setting.source !== "country") return null;
    const pending =
      backToGlobal.has(setting.key) &&
      getValues(setting.key) === setting.global_value;

    return (
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
        {pending
          ? t("backToGlobal")
          : t("globalHint", {
              value:
                typeof setting.global_value === "boolean"
                  ? t(setting.global_value ? "on" : "off")
                  : `${setting.global_value} ${unit ?? ""}`.trim(),
            })}
        {canEdit && !pending && (
          <button
            type="button"
            onClick={() => applyGlobal(setting)}
            className="font-medium text-secondary underline-offset-2 hover:underline"
          >
            {t("useGlobal")}
          </button>
        )}
      </p>
    );
  };

  const numberField = (setting: PlatformSetting) => {
    const id = `setting-${setting.key}`;
    const error = errors[setting.key];
    // "times" next to a count adds nothing; hours, days and % do
    const unit = setting.unit === "count" ? null : setting.unit_label;

    return (
      <LabeledField
        key={setting.key}
        id={id}
        label={setting.label}
        error={error}
      >
        <div className="flex items-center gap-2.5">
          <Input
            {...register(setting.key, {
              valueAsNumber: true,
              validate: (value) => {
                if (typeof value !== "number" || !Number.isInteger(value)) {
                  return t("errors.whole");
                }
                if (setting.min !== null && value < setting.min) {
                  return t("errors.min", { min: setting.min });
                }
                if (setting.max !== null && value > setting.max) {
                  return t("errors.max", { max: setting.max });
                }
                return true;
              },
            })}
            {...fieldA11yProps(id, error)}
            type="number"
            inputMode="numeric"
            step={1}
            min={setting.min ?? undefined}
            max={setting.max ?? undefined}
            dir="ltr"
            disabled={!canEdit}
            className="h-10 w-28 bg-background tabular-nums"
          />
          {unit && (
            <span className="text-xs text-muted-foreground">{unit}</span>
          )}
        </div>
        {globalHint(setting, unit)}
      </LabeledField>
    );
  };

  const switchField = (setting: PlatformSetting) => {
    const id = `setting-${setting.key}`;

    return (
      <Controller
        key={setting.key}
        control={control}
        name={setting.key}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-2">
            <div className="flex min-h-10 items-center justify-between gap-4 rounded-lg border border-border bg-background px-3 py-2">
              <FieldLabel
                htmlFor={id}
                className="text-sm leading-snug font-medium"
              >
                {setting.label}
              </FieldLabel>
              <Switch
                id={id}
                checked={field.value === true}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                disabled={!canEdit}
                aria-invalid={fieldState.invalid}
              />
            </div>
            <FieldError className="text-[13px]" errors={[fieldState.error]} />
            {globalHint(setting, null)}
          </Field>
        )}
      />
    );
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
    >
      {sections.map((section) => (
        <section
          key={section.key}
          aria-labelledby={`settings-${section.key}`}
          className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
        >
          <div className="flex flex-col gap-1">
            <h2
              id={`settings-${section.key}`}
              className="text-base font-bold text-foreground"
            >
              {section.title}
            </h2>
            <p className="text-xs text-muted-foreground">
              {section.description}
            </p>
          </div>

          <div className="grid items-start gap-x-8 gap-y-5 md:grid-cols-2">
            {section.settings.map((setting) =>
              setting.type === "boolean"
                ? switchField(setting)
                : numberField(setting),
            )}
          </div>
        </section>
      ))}

      {canEdit && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
          <p className="me-auto text-xs text-muted-foreground">
            {isDirty ? t("unsaved") : t("saveHint")}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={!isDirty || isSubmitting}
            onClick={() => {
              setBackToGlobal(new Set());
              reset();
            }}
          >
            {t("discard")}
          </Button>
          <Button type="submit" disabled={!isDirty || isSubmitting}>
            {isSubmitting && <Spinner />}
            {tCommon("Save")}
          </Button>
        </div>
      )}
    </form>
  );
}
