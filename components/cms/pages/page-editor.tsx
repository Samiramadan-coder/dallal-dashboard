"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, Save } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { deleteStaticPage, saveStaticPage } from "@/lib/actions/pages";
import { cn } from "@/lib/utils";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";
import type { Localized, PageSlug, StaticPage } from "@/types/pages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import { MarkdownEditor } from "@/components/form/markdown-field";
import DeleteBtn from "@/components/reusable/delete-btn";

const EMPTY: Localized = { en: "", ar: "" };
// Radix Select can't hold an empty value; this one is "every country"
const ALL = "all";

export const DATE_TIME = { dateStyle: "medium", timeStyle: "short" } as const;

// One page's editor, in place of the list: the version every country sees,
// or a country's own. A country without one starts from the general text
export default function PageEditor({
  slug,
  pages,
  countries,
  canEdit,
  onBack,
}: {
  slug: PageSlug;
  // This slug's versions
  pages: StaticPage[];
  countries: Country[];
  canEdit: boolean;
  onBack: () => void;
}) {
  const t = useTranslations("Cms.staticPages");
  const tFilters = useTranslations("Common.filters");
  const locale = useLocale() as Locale;
  const [country, setCountry] = useState<string>(ALL);

  const byCountry = new Map(
    pages.map((page) => [page.country?.toUpperCase() ?? ALL, page]),
  );
  const general = byCountry.get(ALL) ?? null;
  const page = byCountry.get(country) ?? null;
  const selected =
    countries.find((c) => c.code.toUpperCase() === country) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label={t("breadcrumb")}
          className="flex items-center gap-2 text-[13px]"
        >
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 rounded text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-secondary"
          >
            <ChevronLeft className="size-4 rtl:-scale-x-100" aria-hidden />
            {t("allPages")}
          </button>
          <span aria-hidden className="text-muted-foreground">
            /
          </span>
          <span aria-current="page" className="font-semibold text-foreground">
            {t(`slugs.${slug}`)}
          </span>
        </nav>

        {countries.length > 0 && (
          <Select value={country} onValueChange={setCountry}>
            <SelectTrigger
              aria-label={t("version")}
              className="h-9 min-w-48 bg-card text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{tFilters("allCountries")}</SelectItem>
              {countries.map((c) => (
                <SelectItem key={c.code} value={c.code.toUpperCase()}>
                  {byCountry.has(c.code.toUpperCase())
                    ? t("ownVersion", { country: c.name[locale] })
                    : c.name[locale]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <VersionForm
        // A fresh form per version, so its fields start from that version
        key={`${slug}-${country}`}
        slug={slug}
        country={selected}
        page={page}
        // A new country version starts as a copy of the general text
        start={page ?? general}
        canEdit={canEdit}
        onDeleted={() => setCountry(ALL)}
      />
    </div>
  );
}

function VersionForm({
  slug,
  country,
  page,
  start,
  canEdit,
  onDeleted,
}: {
  slug: PageSlug;
  country: Country | null;
  page: StaticPage | null;
  start: StaticPage | null;
  canEdit: boolean;
  onDeleted: () => void;
}) {
  const t = useTranslations("Cms.staticPages");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const uiLocale = useLocale() as Locale;
  const id = useId();

  const [lang, setLang] = useState<Locale>(uiLocale);
  const [title, setTitle] = useState<Localized>(start?.title ?? EMPTY);
  const [body, setBody] = useState<Localized>(start?.body ?? EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const error = (field: "title" | "body") => {
    const message = errors[`${field}.${lang}`];
    return message ? { type: "server", message } : undefined;
  };
  const dir = lang === "ar" ? "rtl" : "ltr";

  const save = async () => {
    const missing: Record<string, string> = {};
    for (const locale of ["en", "ar"] as const) {
      if (!title[locale].trim()) missing[`title.${locale}`] = t("required");
      if (!body[locale].trim()) missing[`body.${locale}`] = t("required");
    }
    setErrors(missing);
    const first = Object.keys(missing)[0];
    if (first) {
      // Show the language with the problem
      setLang(first.endsWith(".en") ? "en" : "ar");
      return;
    }

    setSaving(true);
    const result = await saveStaticPage(slug, {
      country: country?.code.toUpperCase() ?? null,
      title,
      body,
    });
    setSaving(false);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      toast.error(result.message || tCommon("UpdateFailed"));
      return;
    }
    toast.success(result.data.message || tCommon("UpdatedSuccessfully"));
  };

  const remove = async () => {
    if (!page) return;
    const result = await deleteStaticPage(page.id);
    if (!result.ok) {
      toast.error(result.message || tCommon("DeleteFailed"));
      return false;
    }
    toast.success(result.data.message || tCommon("DeletedSuccessfully"));
    onDeleted();
  };

  const languages = [
    { value: "en", label: tCommon("English") },
    { value: "ar", label: tCommon("Arabic") },
  ] as const;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={t("language")} className="flex gap-1">
          {languages.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={lang === item.value}
              onClick={() => setLang(item.value)}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                lang === item.value
                  ? "bg-secondary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                // The other language has a missing field
                lang !== item.value &&
                  (errors[`title.${item.value}`] ||
                    errors[`body.${item.value}`]) &&
                  "text-destructive",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {canEdit && (
          <div className="flex items-center gap-2">
            {country && page && <DeleteBtn onDelete={remove} />}
            <Button
              type="button"
              onClick={save}
              disabled={saving}
              className="bg-secondary text-primary-foreground hover:bg-secondary/90"
            >
              {saving ? <Spinner /> : <Save />}
              {t("saveChanges")}
            </Button>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {country
          ? page
            ? t("forCountry", { country: country.name[uiLocale] })
            : t("newCountry", { country: country.name[uiLocale] })
          : t("forAll")}
      </p>

      <LabeledField
        required
        id={`${id}-title`}
        label={t("title")}
        error={error("title")}
      >
        <Input
          {...fieldA11yProps(`${id}-title`, error("title"))}
          dir={dir}
          value={title[lang]}
          readOnly={!canEdit}
          onChange={(event) =>
            setTitle({ ...title, [lang]: event.target.value })
          }
          className="h-10 bg-card"
        />
      </LabeledField>

      <LabeledField
        required
        id={`${id}-body`}
        label={t("body")}
        error={error("body")}
      >
        <MarkdownEditor
          // Keyed by language so each keeps its own edit / preview mode
          key={lang}
          id={`${id}-body`}
          dir={dir}
          value={body[lang]}
          onChange={(value) => setBody({ ...body, [lang]: value })}
          invalid={!!error("body")}
          describedBy={
            fieldA11yProps(`${id}-body`, error("body"))["aria-describedby"]
          }
          readOnly={!canEdit}
        />
      </LabeledField>

      {page && (
        <p className="text-[11px] text-muted-foreground">
          {t("lastSaved", {
            date: format.dateTime(new Date(page.updated_at), DATE_TIME),
          })}
        </p>
      )}
    </>
  );
}
