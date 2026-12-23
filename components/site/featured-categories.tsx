"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, RotateCcw, Shapes, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { saveFeaturedCategories } from "@/lib/actions/site";
import type { Translated } from "@/types/categories";
import type { Locale } from "@/types/shared";
import {
  FEATURED_CATEGORIES_MAX,
  type FeaturedCategory,
} from "@/types/site";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import EmptyState from "@/components/reusable/empty-state";
import SortableList from "@/components/reusable/sortable-list";

type Option = { key: string; name: Translated };

// The categories on the home page of one country, in order. Drag to
// reorder, add from the active catalog, remove; Save sends the whole list
export default function FeaturedCategoriesEditor({
  country,
  featured,
  catalog,
  canEdit,
}: {
  country: string;
  featured: FeaturedCategory[];
  // Active categories that can be added; empty without catalog.view
  catalog: Option[];
  // marketing.edit
  canEdit: boolean;
}) {
  const t = useTranslations("Site.featuredCategories");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;

  // SortableList keys rows by number: every key gets a fixed one
  const universe = [
    ...featured.map((category) => category.key),
    ...catalog
      .map((option) => option.key)
      .filter((key) => !featured.some((category) => category.key === key)),
  ];
  const nameOf = (key: string) =>
    catalog.find((option) => option.key === key)?.name[locale] ??
    featured.find((category) => category.key === key)?.name ??
    key;

  const savedKeys = featured.map((category) => category.key);
  const [keys, setKeys] = useState(savedKeys);
  const [saving, setSaving] = useState(false);
  // A fresh server answer replaces the list
  const [previous, setPrevious] = useState(featured);
  if (featured !== previous) {
    setPrevious(featured);
    setKeys(savedKeys);
  }

  const dirty = keys.join(",") !== savedKeys.join(",");
  const full = keys.length >= FEATURED_CATEGORIES_MAX;
  const addable = catalog.filter((option) => !keys.includes(option.key));
  const rows = keys.map((key) => ({ id: universe.indexOf(key), key }));

  const reorder = async (ids: number[]) => {
    setKeys(ids.map((id) => universe[id]));
    return true;
  };

  const save = async () => {
    setSaving(true);
    const result = await saveFeaturedCategories(country, keys);
    setSaving(false);

    if (!result.ok) {
      toast.error(result.message || tCommon("UpdateFailed"));
      return;
    }
    toast.success(result.data.message || tCommon("UpdatedSuccessfully"));
  };

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-foreground">
            {t("title")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("description", { max: FEATURED_CATEGORIES_MAX })}
          </p>
        </div>

        {canEdit && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!dirty || saving}
              onClick={() => setKeys(savedKeys)}
            >
              <RotateCcw />
              {t("discard")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!dirty || saving}
              onClick={() => void save()}
              className="bg-secondary text-primary-foreground hover:bg-secondary/90"
            >
              {saving ? <Spinner /> : <Check />}
              {tCommon("Save")}
            </Button>
          </div>
        )}
      </header>

      {rows.length === 0 ? (
        <EmptyState size="compact" icon={Shapes} title={t("empty")} />
      ) : (
        <SortableList
          id={`featured-categories-${country}`}
          items={rows}
          onReorder={reorder}
          handleLabel={(row) => t("dragHandle", { name: nameOf(row.key) })}
          handleClassName={cn("size-6", !canEdit && "hidden")}
          renderItem={(row, handle, index) => (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5">
              {handle}
              <span className="w-4 text-[11px] tabular-nums text-muted-foreground">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-foreground">
                {nameOf(row.key)}
              </span>
              {canEdit && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={saving}
                  aria-label={t("remove", { name: nameOf(row.key) })}
                  onClick={() =>
                    setKeys((list) => list.filter((key) => key !== row.key))
                  }
                  className="text-muted-foreground hover:text-destructive [&_svg]:size-3.5"
                >
                  <X />
                </Button>
              )}
            </div>
          )}
        />
      )}

      {canEdit && addable.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Select
            // Resets after each pick
            value=""
            disabled={full || saving}
            onValueChange={(key) => setKeys((list) => [...list, key])}
          >
            <SelectTrigger
              aria-label={t("add")}
              className="h-9 w-64 bg-card text-xs"
            >
              <SelectValue placeholder={t("add")} />
            </SelectTrigger>
            <SelectContent>
              {addable.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.name[locale]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {full && (
            <span className="text-xs text-muted-foreground">
              {t("full", { max: FEATURED_CATEGORIES_MAX })}
            </span>
          )}
        </div>
      )}

      {dirty && (
        <p role="status" className="text-xs font-medium text-primary">
          {t("unsaved")}
        </p>
      )}
    </section>
  );
}
