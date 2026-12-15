"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import {
  createHelpArticle,
  updateHelpArticle,
} from "@/lib/actions/help-articles";
import { cn } from "@/lib/utils";
import {
  HELP_TOPICS,
  SLUG_PATTERN,
  type HelpArticle,
  type HelpTopic,
} from "@/types/help-articles";
import type { Localized } from "@/types/pages";
import type { Locale } from "@/types/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

const EMPTY: Localized = { en: "", ar: "" };

// English question → "english-question", for the slug the admin can change
const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const LABEL =
  "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";

// The inline card that edits an article in place of its row, or adds one
// at the end of the list
export default function ArticleForm({
  article,
  topic: defaultTopic,
  sort,
  onDone,
}: {
  article: HelpArticle | null;
  topic: HelpTopic;
  // Where a new article goes in its topic
  sort: number;
  onDone: () => void;
}) {
  const t = useTranslations("Cms.faq.form");
  const tTopics = useTranslations("Cms.faq.topics");
  const tCommon = useTranslations("Common");
  const uiLocale = useLocale() as Locale;
  const id = useId();

  const [lang, setLang] = useState<Locale>(uiLocale);
  const [title, setTitle] = useState<Localized>(article?.title ?? EMPTY);
  const [body, setBody] = useState<Localized>(article?.body ?? EMPTY);
  const [slug, setSlug] = useState(article?.slug ?? "");
  // The slug follows the English question until the admin edits it
  const [slugEdited, setSlugEdited] = useState(!!article);
  const [topic, setTopic] = useState<HelpTopic>(article?.topic ?? defaultTopic);
  const [published, setPublished] = useState(article?.is_published ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const error = (field: string) =>
    errors[field] ? { type: "server", message: errors[field] } : undefined;
  const dir = lang === "ar" ? "rtl" : "ltr";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    const missing: Record<string, string> = {};
    for (const locale of ["en", "ar"] as const) {
      if (!title[locale].trim()) missing[`title.${locale}`] = t("required");
      if (!body[locale].trim()) missing[`body.${locale}`] = t("required");
    }
    if (!SLUG_PATTERN.test(slug)) missing.slug = t("slugInvalid");
    setErrors(missing);
    const language = Object.keys(missing).find((key) => key.includes("."));
    if (language) setLang(language.endsWith(".en") ? "en" : "ar");
    if (Object.keys(missing).length > 0) return;

    // A moved article goes to the end of its new topic
    const payload = {
      slug,
      topic,
      title,
      body,
      is_published: published,
      sort: article && article.topic === topic ? article.sort : sort,
    };

    setSaving(true);
    const result = article
      ? await updateHelpArticle(article.id, payload)
      : await createHelpArticle(payload);
    setSaving(false);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      toast.error(
        result.message || tCommon(article ? "UpdateFailed" : "CreationFailed"),
      );
      return;
    }

    toast.success(
      result.data.message ||
        tCommon(article ? "UpdatedSuccessfully" : "CreatedSuccessfully"),
    );
    onDone();
  };

  const languages = [
    { value: "en", label: "EN" },
    { value: "ar", label: "AR" },
  ] as const;

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={article ? t("editLabel") : t("addLabel")}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-xs"
    >
      <div role="group" aria-label={t("language")} className="flex gap-1">
        {languages.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={lang === item.value}
            onClick={() => setLang(item.value)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
              lang === item.value
                ? "bg-secondary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground",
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

      <LabeledField
        id={`${id}-question`}
        label={t("question")}
        labelClassName={LABEL}
        error={error(`title.${lang}`)}
      >
        <Input
          {...fieldA11yProps(`${id}-question`, error(`title.${lang}`))}
          dir={dir}
          value={title[lang]}
          onChange={(event) => {
            setTitle({ ...title, [lang]: event.target.value });
            if (lang === "en" && !slugEdited) {
              setSlug(slugify(event.target.value));
            }
          }}
          className="h-10 bg-card"
        />
      </LabeledField>

      <LabeledField
        id={`${id}-answer`}
        label={t("answer")}
        labelClassName={LABEL}
        error={error(`body.${lang}`)}
      >
        <Textarea
          {...fieldA11yProps(`${id}-answer`, error(`body.${lang}`))}
          dir={dir}
          rows={4}
          value={body[lang]}
          onChange={(event) => setBody({ ...body, [lang]: event.target.value })}
          className="min-h-24 bg-card"
        />
      </LabeledField>

      <div className="grid gap-4 sm:grid-cols-[12rem_1fr_auto] sm:items-start">
        <LabeledField
          id={`${id}-topic`}
          label={t("topic")}
          labelClassName={LABEL}
          error={error("topic")}
        >
          <Select
            value={topic}
            onValueChange={(value) => setTopic(value as HelpTopic)}
          >
            <SelectTrigger id={`${id}-topic`} className="h-9 bg-card text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {HELP_TOPICS.map((value) => (
                <SelectItem key={value} value={value}>
                  {tTopics(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabeledField>

        <LabeledField
          id={`${id}-slug`}
          label={t("slug")}
          labelClassName={LABEL}
          error={error("slug")}
        >
          <Input
            {...fieldA11yProps(`${id}-slug`, error("slug"))}
            dir="ltr"
            value={slug}
            placeholder="how-to-verify"
            onChange={(event) => {
              setSlugEdited(true);
              setSlug(event.target.value);
            }}
            className="h-9 bg-card text-xs"
          />
        </LabeledField>

        <label className="flex h-9 items-center gap-2 self-end text-xs font-medium text-foreground">
          <Switch checked={published} onCheckedChange={setPublished} />
          {t("published")}
        </label>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onDone}>
          {tCommon("Cancel")}
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={saving}
          className="bg-secondary text-primary-foreground hover:bg-secondary/90"
        >
          {saving ? <Spinner /> : <Check />}
          {tCommon("Save")}
        </Button>
      </div>
    </form>
  );
}
