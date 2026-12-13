"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { FolderInputIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { changeListingCategory } from "@/lib/actions/listings";
import type { Locale } from "@/types/shared";
import type { Listing } from "@/types/listings";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { LabeledField } from "@/components/form/labeled-field";
import type { CategoryOption } from "./filters";
import { useCategory } from "./use-category";

// Moves a listing to another category / type of the same audience (store
// listings stay in the merchant categories). Mounted per listing (key), so
// it starts from the listing's own category and type
export default function ChangeCategoryDialog({
  listing,
  categories,
  open,
  onOpenChange,
  onDone,
}: {
  listing: Pick<Listing, "id" | "title" | "category" | "type">;
  categories: CategoryOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations("Listings.changeCategory");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const id = useId();

  const current = categories.find((item) => item.key === listing.category);
  // The API refuses another audience (wrong_audience)
  const choices = current
    ? categories.filter((item) => item.audience === current.audience)
    : categories;

  const [category, setCategory] = useState(listing.category);
  const [type, setType] = useState<string | null>(listing.type);

  const chosen = categories.find((item) => item.key === category);
  const loaded = useCategory(chosen?.id);
  const types =
    loaded.status === "ready"
      ? loaded.category.types.filter((item) => item.is_active)
      : [];
  const typesLoading = loaded.status === "loading";
  // A category with types needs one; one without takes none
  const needsType = types.length > 0;
  const chosenType = types.find((item) => item.key === type);

  const unchanged = category === listing.category && type === listing.type;
  const incomplete = typesLoading || (needsType && !chosenType);

  async function confirm(reason: string) {
    const result = await changeListingCategory(listing.id, {
      category,
      type: needsType ? (type ?? null) : null,
      reason,
    });
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("success"));
    onDone?.();
  }

  const categoryId = `${id}-category`;
  const typeId = `${id}-type`;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={FolderInputIcon}
      title={t("title")}
      description={t("description", { title: listing.title })}
      confirmLabel={t("button")}
      confirmDisabled={unchanged || incomplete}
      onConfirm={confirm}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <LabeledField id={categoryId} label={t("category")} required>
          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value);
              setType(null);
            }}
          >
            <SelectTrigger id={categoryId} className="w-full bg-background">
              <SelectValue>{chosen?.name[locale] ?? category}</SelectValue>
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

        <LabeledField id={typeId} label={t("type")} required={needsType}>
          <Select
            value={chosenType?.key ?? ""}
            onValueChange={setType}
            disabled={!needsType}
          >
            <SelectTrigger id={typeId} className="w-full bg-background">
              <SelectValue
                placeholder={
                  typesLoading
                    ? t("loadingTypes")
                    : needsType
                      ? t("chooseType")
                      : t("noTypes")
                }
              >
                {chosenType?.name[locale]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {types.map((item) => (
                <SelectItem key={item.key} value={item.key}>
                  {item.name[locale]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabeledField>
      </div>
      <p className="text-xs text-muted-foreground">{t("hint")}</p>
    </ConfirmDialog>
  );
}
