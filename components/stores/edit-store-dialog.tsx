"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { PencilIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { updateStore } from "@/lib/actions/stores";
import type { StoreDetail, StoreUpdate } from "@/types/stores";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

// The API takes 1800 onwards
const MIN_YEAR = 1800;

// "Rings, Bridal" → ["Rings", "Bridal"]; Arabic commas work too
const toList = (value: string) =>
  value
    .split(/[,،\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

const toForm = (detail: StoreDetail) => ({
  ar: detail.names.ar ?? "",
  en: detail.names.en ?? "",
  description: detail.description ?? "",
  aboutAr: detail.abouts.ar ?? "",
  aboutEn: detail.abouts.en ?? "",
  founded: detail.founded_year?.toString() ?? "",
  specialities: (detail.specialities ?? []).join(", "),
  brands: (detail.brands ?? []).join(", "),
  delivers: detail.delivers_in_country,
});

// Edits a store's public info, with a reason for the audit log. stores.edit.
// Only the fields that changed are sent. Mounted while open, so it starts
// from the store as it is now
export default function EditStoreDialog({
  detail,
  onOpenChange,
  onDone,
}: {
  detail: StoreDetail;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations("Stores.edit");
  const tCommon = useTranslations("Common");
  const id = useId();

  const [initial] = useState(() => toForm(detail));
  const [form, setForm] = useState(initial);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const maxYear = new Date().getFullYear();
  const year = form.founded.trim() ? Number(form.founded) : null;
  const yearValid =
    year === null ||
    (Number.isInteger(year) && year >= MIN_YEAR && year <= maxYear);
  // A name the store has can't be emptied
  const namesValid =
    (form.ar.trim() || !initial.ar) && (form.en.trim() || !initial.en);

  const changes: StoreUpdate = {};
  if (form.ar !== initial.ar || form.en !== initial.en) {
    changes.name = { ar: form.ar.trim(), en: form.en.trim() };
  }
  if (form.description !== initial.description) {
    changes.description = form.description.trim() || null;
  }
  // The API takes both languages together
  if (form.aboutAr !== initial.aboutAr || form.aboutEn !== initial.aboutEn) {
    changes.about = { ar: form.aboutAr.trim(), en: form.aboutEn.trim() };
  }
  if (form.founded !== initial.founded) changes.founded_year = year;
  if (form.specialities !== initial.specialities) {
    changes.specialities = toList(form.specialities);
  }
  if (form.brands !== initial.brands) changes.brands = toList(form.brands);
  if (form.delivers !== initial.delivers) {
    changes.delivers_in_country = form.delivers;
  }

  async function confirm(reason: string) {
    const result = await updateStore(detail.id, changes, reason);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("success"));
    onDone?.();
  }

  const field = (key: "ar" | "en" | "specialities" | "brands") => ({
    ...fieldA11yProps(`${id}-${key}`),
    value: form[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      set(key, event.target.value),
    className: "bg-background",
  });

  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      icon={PencilIcon}
      title={t("title")}
      description={t("description", { name: detail.name })}
      confirmLabel={tCommon("Confirm")}
      confirmDisabled={
        Object.keys(changes).length === 0 || !yearValid || !namesValid
      }
      onConfirm={confirm}
    >
      <div className="-mx-1 flex max-h-[40vh] flex-col gap-3 overflow-x-hidden overflow-y-auto px-1 py-1">
        <LabeledField id={`${id}-ar`} label={t("nameAr")}>
          <Input {...field("ar")} dir="rtl" />
        </LabeledField>
        <LabeledField id={`${id}-en`} label={t("nameEn")}>
          <Input {...field("en")} dir="ltr" />
        </LabeledField>
        <LabeledField id={`${id}-aboutAr`} label={t("aboutAr")}>
          <Textarea
            {...fieldA11yProps(`${id}-aboutAr`)}
            value={form.aboutAr}
            onChange={(event) => set("aboutAr", event.target.value)}
            dir="rtl"
            rows={3}
            className="min-h-20 bg-background"
          />
        </LabeledField>
        <LabeledField id={`${id}-aboutEn`} label={t("aboutEn")}>
          <Textarea
            {...fieldA11yProps(`${id}-aboutEn`)}
            value={form.aboutEn}
            onChange={(event) => set("aboutEn", event.target.value)}
            dir="ltr"
            rows={3}
            className="min-h-20 bg-background"
          />
          <p className="text-xs text-muted-foreground">{t("aboutHint")}</p>
        </LabeledField>
        <LabeledField id={`${id}-description`} label={t("internalDescription")}>
          <Textarea
            {...fieldA11yProps(`${id}-description`)}
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            rows={3}
            className="min-h-20 bg-background"
          />
          <p className="text-xs text-muted-foreground">
            {t("internalDescriptionHint")}
          </p>
        </LabeledField>
        <LabeledField id={`${id}-founded`} label={t("founded")}>
          <Input
            {...fieldA11yProps(`${id}-founded`)}
            type="number"
            inputMode="numeric"
            min={MIN_YEAR}
            max={maxYear}
            dir="ltr"
            value={form.founded}
            onChange={(event) => set("founded", event.target.value)}
            className="bg-background tabular-nums"
          />
          {!yearValid && (
            <p className="text-xs text-destructive">
              {t("invalidYear", { max: String(maxYear) })}
            </p>
          )}
        </LabeledField>
        <LabeledField id={`${id}-specialities`} label={t("specialities")}>
          <Input {...field("specialities")} />
          <p className="text-xs text-muted-foreground">{t("listHint")}</p>
        </LabeledField>
        <LabeledField id={`${id}-brands`} label={t("brands")}>
          <Input {...field("brands")} />
          <p className="text-xs text-muted-foreground">{t("listHint")}</p>
        </LabeledField>
        <label className="flex items-center justify-between gap-3 text-sm font-semibold text-foreground">
          {t("delivers")}
          <Switch
            checked={form.delivers}
            onCheckedChange={(value) => set("delivers", value)}
          />
        </label>
      </div>
    </ConfirmDialog>
  );
}
