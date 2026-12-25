"use client";

import { useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { deleteSeo } from "@/lib/actions/site";
import type { Locale } from "@/types/shared";
import type { SeoMeta, SeoPage } from "@/types/site";
import { Button } from "@/components/ui/button";
import EditBtn from "@/components/reusable/edit-btn";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import StatusBadge from "@/components/reusable/status-badge";
import SeoForm from "./seo-form";
import { seoText } from "./seo-text";

// Where a page's meta comes from in the chosen scope
type Source = "own" | "everyCountry" | "none";

// The share title and description of every site page, for one country
// (`country`) or for every country (`country` null)
export default function SeoPages({
  pages,
  country,
  countryName,
  canEdit,
}: {
  pages: SeoPage[];
  country: string | null;
  countryName: string;
  // marketing.edit
  canEdit: boolean;
}) {
  const t = useTranslations("Site.seo");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as Locale;
  const [editing, setEditing] = useState<SeoPage | null>(null);

  const ownMeta = (page: SeoPage) =>
    country
      ? (page.countries.find(
          (meta) => meta.country?.toUpperCase() === country.toUpperCase(),
        ) ?? null)
      : page.global;

  const reset = async (meta: SeoMeta) => {
    const result = await deleteSeo(meta.id);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || tCommon("DeletedSuccessfully"));
  };

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <header className="space-y-1">
        <h2 className="text-sm font-semibold text-foreground">{t("title")}</h2>
        <p className="text-xs text-muted-foreground">
          {country ? t("descriptionCountry") : t("descriptionAll")}
        </p>
      </header>

      <ul className="flex flex-col gap-2">
        {pages.map((page) => {
          const own = ownMeta(page);
          const shown = own ?? (country ? page.global : null);
          const source: Source = own ? "own" : shown ? "everyCountry" : "none";
          const title = seoText(shown?.title, locale);
          const description = seoText(shown?.description, locale);

          return (
            <li
              key={page.page}
              className="flex items-start gap-3 rounded-lg border border-border p-3"
            >
              <div className="relative aspect-[1.91/1] w-28 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted">
                {shown?.og_image_url && (
                  <Image
                    src={shown.og_image_url}
                    alt=""
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-semibold text-foreground">
                    {page.page_label}
                  </span>
                  {country && (
                    <StatusBadge
                      status={source === "own" ? "active" : "neutral"}
                      label={t(`source.${source}`)}
                    />
                  )}
                </div>
                {source === "none" ? (
                  <p className="text-xs text-muted-foreground">
                    {t("notWritten")}
                  </p>
                ) : (
                  <>
                    <p className="truncate text-[13px] text-foreground">
                      {title || t("missingLanguage")}
                    </p>
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {description || t("noDescription")}
                    </p>
                  </>
                )}
              </div>

              {canEdit && (
                <div className="flex items-center gap-0.5">
                  <EditBtn onClick={() => setEditing(page)} />
                  {country && own && (
                    <ConfirmDialog
                      requireReason={false}
                      icon={RotateCcw}
                      title={t("reset.title", { page: page.page_label })}
                      description={t("reset.description", {
                        country: countryName,
                      })}
                      confirmLabel={t("reset.confirm")}
                      onConfirm={() => reset(own)}
                      trigger={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t("reset.confirm")}
                          className="text-muted-foreground [&_svg]:size-3.5"
                        >
                          <RotateCcw />
                        </Button>
                      }
                    />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {editing && (
        <SeoForm
          key={editing.page}
          page={editing.page}
          pageLabel={editing.page_label}
          country={country}
          countryName={countryName}
          meta={ownMeta(editing)}
          fallback={country ? editing.global : null}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
