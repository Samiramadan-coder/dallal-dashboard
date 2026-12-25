"use client";

import { useRef } from "react";
import { toast } from "sonner";
import z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";

import { toFormData } from "@/lib/api/form-data";
import { saveSeo } from "@/lib/actions/site";
import {
  BANNER_IMAGE_TYPES,
  SEO_DESCRIPTION_MAX,
  SEO_IMAGE_MAX_BYTES,
  SEO_TITLE_MAX,
  type SeoMeta,
} from "@/types/site";
import type { T } from "@/types/shared";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import Footer from "@/components/form/footer";
import Header from "@/components/form/header";
import SingleFormImageUploader from "@/components/form/single-image-uploader";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import { seoText } from "./seo-text";

const TEXTS = [
  "title_ar",
  "title_en",
  "description_ar",
  "description_en",
] as const;

// `t` gets keys under Site.seo.form
const seoSchema = (t: T) =>
  z
    .object({
      title_ar: z.string().trim().max(SEO_TITLE_MAX, t("title.tooLong")),
      title_en: z.string().trim().max(SEO_TITLE_MAX, t("title.tooLong")),
      description_ar: z
        .string()
        .trim()
        .max(SEO_DESCRIPTION_MAX, t("description.tooLong")),
      description_en: z
        .string()
        .trim()
        .max(SEO_DESCRIPTION_MAX, t("description.tooLong")),
      // The current URL, a newly picked file, or "" for none
      og_image: z.union([z.string(), z.instanceof(Blob)]),
    })
    .superRefine((values, ctx) => {
      if (
        values.og_image instanceof Blob &&
        values.og_image.size > SEO_IMAGE_MAX_BYTES
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["og_image"],
          message: t("image.tooLarge"),
        });
      }
      // The API answers 422 to a request with nothing to save
      if (TEXTS.every((key) => !values[key]) && values.og_image === "") {
        ctx.addIssue({
          code: "custom",
          path: ["title_ar"],
          message: t("empty"),
        });
      }
    });

type SeoFormValues = z.infer<ReturnType<typeof seoSchema>>;

// The API names text errors "title.ar"; the form "title_ar"
const fieldOf = (key: string) =>
  [...TEXTS, "og_image" as const].find(
    (name) => name === key.replace(".", "_"),
  );

// Writes a page's meta for one country (`country`), or for every country
// (`country` null). `meta` is what that scope has now; `fallback`, for a
// country, the every-country values its empty fields show as placeholders
export default function SeoForm({
  page,
  pageLabel,
  country,
  countryName,
  meta,
  fallback,
  onClose,
}: {
  page: string;
  pageLabel: string;
  country: string | null;
  countryName: string;
  meta: SeoMeta | null;
  fallback: SeoMeta | null;
  onClose: () => void;
}) {
  const t = useTranslations("Site.seo.form");
  const tCommon = useTranslations("Common");
  const form = useRef<HTMLFormElement>(null);

  const {
    control,
    register,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SeoFormValues>({
    resolver: zodResolver(seoSchema((key) => t(key as never))),
    defaultValues: {
      title_ar: seoText(meta?.title, "ar"),
      title_en: seoText(meta?.title, "en"),
      description_ar: seoText(meta?.description, "ar"),
      description_en: seoText(meta?.description, "en"),
      og_image: meta?.og_image_url ?? "",
    },
  });

  const onSubmit: SubmitHandler<SeoFormValues> = async (values) => {
    // Every language is sent: one sent empty is removed
    const result = await saveSeo(
      page,
      toFormData({
        country: country ?? undefined,
        title: { ar: values.title_ar, en: values.title_en },
        description: {
          ar: values.description_ar,
          en: values.description_en,
        },
        og_image: values.og_image instanceof Blob ? values.og_image : undefined,
        remove_og_image:
          !!meta?.og_image_url && values.og_image === "" ? true : undefined,
      }),
    );

    if (!result.ok) {
      Object.entries(result.fieldErrors ?? {}).forEach(([field, message]) => {
        const key = fieldOf(field);
        if (key) setError(key, { type: "server", message });
      });
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }

    toast.success(result.data.message || tCommon("UpdatedSuccessfully"));
    onClose();
  };

  const placeholder = (key: (typeof TEXTS)[number]) => {
    const [field, lang] = key.split("_") as [
      "title" | "description",
      "ar" | "en",
    ];
    return seoText(fallback?.[field], lang) || undefined;
  };

  const text = (
    key: (typeof TEXTS)[number],
    multiline: boolean,
    max: number,
  ) => {
    const id = `seo-${key}`;
    const dir = key.endsWith("_ar") ? "rtl" : "ltr";
    const props = {
      ...register(key),
      ...fieldA11yProps(id, errors[key]),
      dir,
      maxLength: max,
      placeholder: placeholder(key),
      className: "bg-background",
    };
    return (
      <LabeledField
        id={id}
        label={t(`${key.replace("_", ".") as "title.ar"}`)}
        error={errors[key]}
      >
        {multiline ? (
          <Textarea {...props} rows={3} />
        ) : (
          <Input {...props} className="h-10 bg-background" />
        )}
      </LabeledField>
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 bg-card p-0 sm:max-w-xl"
      >
        <Header
          title={t("heading", { page: pageLabel })}
          description={
            country
              ? t("forCountry", { country: countryName })
              : t("forEveryCountry")
          }
        />

        <form
          ref={form}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            {text("title_ar", false, SEO_TITLE_MAX)}
            {text("title_en", false, SEO_TITLE_MAX)}
          </div>
          <p className="-mt-3 text-xs text-muted-foreground">
            {t("title.hint", { max: SEO_TITLE_MAX })}
          </p>

          {text("description_ar", true, SEO_DESCRIPTION_MAX)}
          {text("description_en", true, SEO_DESCRIPTION_MAX)}
          <p className="-mt-3 text-xs text-muted-foreground">
            {t("description.hint", { max: SEO_DESCRIPTION_MAX })}
          </p>

          <SingleFormImageUploader
            control={control}
            name="og_image"
            label={t("image.label")}
            hint={t("image.hint")}
            accept={BANNER_IMAGE_TYPES}
          />

          {country && fallback && (
            <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              {t("fallbackHint")}
            </p>
          )}
        </form>

        <Footer form={form} loading={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
