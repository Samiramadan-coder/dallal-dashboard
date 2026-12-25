"use client";

import { useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { CalendarRange, GalleryHorizontal, Plus } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { deleteBanner, orderBanners } from "@/lib/actions/site";
import type { Banner } from "@/types/site";
import { Button } from "@/components/ui/button";
import DeleteBtn from "@/components/reusable/delete-btn";
import EditBtn from "@/components/reusable/edit-btn";
import EmptyState from "@/components/reusable/empty-state";
import SortableList from "@/components/reusable/sortable-list";
import StatusBadge from "@/components/reusable/status-badge";
import BannerForm from "./banner-form";

// The API's states, matched to the dashboard's palette; the text is the
// API's own state_label
const STATE_TONE: Record<string, string> = {
  active: "active",
  scheduled: "pending",
  ended: "expired",
};

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;

// The home page slider of one country, in the order it shows. Rows are
// dragged to reorder (saved right away) and edited in a dialog
export default function Banners({
  country,
  banners,
  canEdit,
}: {
  country: string;
  banners: Banner[];
  // marketing.edit
  canEdit: boolean;
}) {
  const t = useTranslations("Site.banners");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  // The banner open in the dialog, or "new"
  const [editing, setEditing] = useState<Banner | "new" | null>(null);

  const reorder = async (ids: number[]) => {
    const result = await orderBanners(country, ids);
    if (!result.ok) {
      toast.error(result.message || tCommon("ReorderFailed"));
      return false;
    }
    toast.success(result.data.message || tCommon("ReorderedSuccessfully"));
    return true;
  };

  const remove = async (banner: Banner) => {
    const result = await deleteBanner(banner.id);
    if (!result.ok) {
      toast.error(result.message || tCommon("DeleteFailed"));
      return false;
    }
    toast.success(result.data.message || tCommon("DeletedSuccessfully"));
  };

  const period = (banner: Banner) => {
    const { starts_at: start, ends_at: end } = banner;
    if (!start && !end) return t("always");
    if (start && end) {
      return format.dateTimeRange(new Date(start), new Date(end), DATE);
    }
    return start
      ? t("from", { date: format.dateTime(new Date(start), DATE) })
      : t("until", { date: format.dateTime(new Date(end!), DATE) });
  };

  const addButton = canEdit && (
    <Button
      type="button"
      size="sm"
      onClick={() => setEditing("new")}
      className="bg-secondary text-primary-foreground hover:bg-secondary/90"
    >
      <Plus />
      {t("add")}
    </Button>
  );

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-foreground">
            {t("title")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("description")}</p>
        </div>
        {banners.length > 0 && addButton}
      </header>

      {banners.length === 0 ? (
        <EmptyState
          size="compact"
          icon={GalleryHorizontal}
          title={t("empty")}
          action={addButton || undefined}
        />
      ) : (
        <SortableList
          id={`banners-${country}`}
          items={banners}
          onReorder={reorder}
          handleLabel={(banner) => t("dragHandle", { link: banner.link })}
          handleClassName={cn("size-6", !canEdit && "hidden")}
          renderItem={(banner, handle, index) => (
            <article className="flex items-center gap-3 rounded-lg border border-border bg-card p-2.5">
              {handle}
              <span className="w-4 text-[11px] tabular-nums text-muted-foreground">
                {index + 1}
              </span>

              <div className="relative aspect-[16/7] w-32 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted sm:w-40">
                <Image
                  src={banner.image_ar_url}
                  alt={banner.title ?? ""}
                  fill
                  sizes="160px"
                  className="object-cover"
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    status={STATE_TONE[banner.state] ?? banner.state}
                    label={banner.state_label}
                  />
                  {!banner.image_en_url && (
                    <span className="text-[11px] text-muted-foreground">
                      {t("arabicOnly")}
                    </span>
                  )}
                </div>
                {banner.title && (
                  // The API falls back to the Arabic title on English pages
                  <p
                    dir="auto"
                    className="truncate text-start text-[13px] font-medium text-foreground"
                  >
                    {banner.title}
                  </p>
                )}
                <p
                  dir="ltr"
                  className={cn(
                    "truncate text-start",
                    banner.title
                      ? "text-[11px] text-muted-foreground"
                      : "text-[13px] font-medium text-foreground",
                  )}
                >
                  {banner.link}
                </p>
                <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <CalendarRange aria-hidden className="size-3" />
                  {period(banner)}
                </p>
              </div>

              {canEdit && (
                <div className="flex items-center gap-0.5">
                  <EditBtn onClick={() => setEditing(banner)} />
                  <DeleteBtn onDelete={() => remove(banner)} />
                </div>
              )}
            </article>
          )}
        />
      )}

      {canEdit && editing && (
        <BannerForm
          // A fresh form for each banner
          key={editing === "new" ? "new" : editing.id}
          country={country}
          banner={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
