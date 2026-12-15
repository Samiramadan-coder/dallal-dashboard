"use client";

import { useState } from "react";
import { Clock, Eye, FileText, Pencil } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { Country } from "@/types/countries";
import { PAGE_SLUGS, type PageSlug, type StaticPage } from "@/types/pages";
import type { Locale } from "@/types/shared";
import { Button } from "@/components/ui/button";
import PageEditor, { DATE_TIME } from "./page-editor";

// The fixed pages, one row each; Edit opens the page's editor in place of
// the list. `canEdit` is catalog.edit; without it the editor only shows
export default function StaticPages({
  pages,
  countries,
  canEdit,
}: {
  pages: StaticPage[];
  countries: Country[];
  canEdit: boolean;
}) {
  const t = useTranslations("Cms.staticPages");
  const [editing, setEditing] = useState<PageSlug | null>(null);

  if (editing) {
    return (
      <PageEditor
        slug={editing}
        pages={pages.filter((page) => page.slug === editing)}
        countries={countries}
        canEdit={canEdit}
        onBack={() => setEditing(null)}
      />
    );
  }

  const hasTerms = pages.some((page) => page.slug === "terms" && !page.country);

  return (
    <div className="flex flex-col gap-2.5">
      {!hasTerms && (
        <p
          role="status"
          className="rounded-xl bg-primary/12 px-4 py-3 text-[13px] text-foreground"
        >
          {t("termsMissing")}
        </p>
      )}

      {PAGE_SLUGS.map((slug) => (
        <PageRow
          key={slug}
          slug={slug}
          pages={pages.filter((page) => page.slug === slug)}
          canEdit={canEdit}
          onOpen={() => setEditing(slug)}
        />
      ))}
    </div>
  );
}

function PageRow({
  slug,
  pages,
  canEdit,
  onOpen,
}: {
  slug: PageSlug;
  pages: StaticPage[];
  canEdit: boolean;
  onOpen: () => void;
}) {
  const t = useTranslations("Cms.staticPages");
  const format = useFormatter();
  const locale = useLocale() as Locale;

  const general = pages.find((page) => !page.country);
  const versions = pages.filter((page) => page.country).length;
  // The newest edit across the general and country versions
  const updated = pages
    .map((page) => page.updated_at)
    .sort()
    .at(-1);

  return (
    <article className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5">
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary"
      >
        <FileText className="size-4" />
      </span>

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-semibold text-foreground">
          {general?.title[locale] || t(`slugs.${slug}`)}
        </h2>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" aria-hidden />
            {updated
              ? t("edited", {
                  date: format.dateTime(new Date(updated), DATE_TIME),
                })
              : t("notWritten")}
          </span>
          {versions > 0 && (
            <span>· {t("countryVersions", { count: versions })}</span>
          )}
        </p>
      </div>

      <span
        dir="ltr"
        className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground"
      >
        /{slug}
      </span>

      <Button
        type="button"
        size="sm"
        onClick={onOpen}
        variant={canEdit ? "default" : "outline"}
        className={
          canEdit
            ? "bg-secondary text-primary-foreground hover:bg-secondary/90"
            : undefined
        }
      >
        {canEdit ? <Pencil /> : <Eye />}
        {canEdit ? (general ? t("edit") : t("write")) : t("view")}
      </Button>
    </article>
  );
}
