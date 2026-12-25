"use client";

import { useRef } from "react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";

import { toFormData } from "@/lib/api/form-data";
import { saveBanner } from "@/lib/actions/site";
import {
  BANNER_IMAGE_TYPES,
  BANNER_TITLE_MAX,
  bannerSchema,
  type Banner,
  type BannerFormValues,
} from "@/types/site";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import Footer from "@/components/form/footer";
import Header from "@/components/form/header";
import SingleFormImageUploader from "@/components/form/single-image-uploader";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";

const FIELDS = [
  "image_ar",
  "image_en",
  "title_ar",
  "title_en",
  "link",
  "starts_at",
  "ends_at",
] as const;

// ISO → the admin's local "2026-12-22T09:00", what datetime-local shows
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// datetime-local has no zone: it is the admin's own local time. "" clears
// the date (Laravel turns it into null)
const toIso = (value: string) => (value ? new Date(value).toISOString() : "");

// Adds a banner to the country, or edits one. Opened by the list, which
// unmounts it on close
export default function BannerForm({
  country,
  banner,
  onClose,
}: {
  country: string;
  banner: Banner | null;
  onClose: () => void;
}) {
  const t = useTranslations("Site.banners.form");
  const tCommon = useTranslations("Common");
  const form = useRef<HTMLFormElement>(null);

  const {
    control,
    register,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BannerFormValues>({
    resolver: zodResolver(bannerSchema((key) => t(key as never))),
    defaultValues: {
      image_ar: banner?.image_ar_url ?? "",
      image_en: banner?.image_en_url ?? "",
      title_ar: banner?.title_ar ?? "",
      title_en: banner?.title_en ?? "",
      link: banner?.link ?? "",
      starts_at: toLocalInput(banner?.starts_at ?? null),
      ends_at: toLocalInput(banner?.ends_at ?? null),
    },
  });

  const onSubmit: SubmitHandler<BannerFormValues> = async (values) => {
    // Only newly picked files are uploaded; a current image (its URL)
    // stays as it is
    const files = {
      ...(values.image_ar instanceof Blob ? { image_ar: values.image_ar } : {}),
      ...(values.image_en instanceof Blob ? { image_en: values.image_en } : {}),
    };
    const removeEnglish =
      !!banner?.image_en_url && values.image_en === "" ? true : undefined;

    const result = await saveBanner(
      toFormData({
        ...(banner ? {} : { country }),
        ...files,
        remove_image_en: removeEnglish,
        // Sent empty on an edit, a title is removed; a new banner just
        // goes without it
        title_ar: values.title_ar || (banner ? "" : undefined),
        title_en: values.title_en || (banner ? "" : undefined),
        link: values.link.trim(),
        starts_at: toIso(values.starts_at),
        ends_at: toIso(values.ends_at),
      }),
      banner?.id,
    );

    if (!result.ok) {
      Object.entries(result.fieldErrors ?? {}).forEach(([field, message]) => {
        const key = FIELDS.find((name) => name === field);
        if (key) setError(key, { type: "server", message });
      });
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }

    toast.success(
      result.data.message ||
        tCommon(banner ? "UpdatedSuccessfully" : "CreatedSuccessfully"),
    );
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 bg-card p-0 sm:max-w-xl"
      >
        <Header
          title={banner ? t("editTitle") : t("addTitle")}
          description={t("description")}
        />

        <form
          ref={form}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
        >
          <SingleFormImageUploader
            control={control}
            name="image_ar"
            label={t("imageAr.label")}
            hint={t("image.hint")}
            accept={BANNER_IMAGE_TYPES}
            required
          />

          <SingleFormImageUploader
            control={control}
            name="image_en"
            label={t("imageEn.label")}
            hint={t("imageEn.hint")}
            accept={BANNER_IMAGE_TYPES}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <LabeledField
              id="banner-title-ar"
              label={t("titleAr.label")}
              error={errors.title_ar}
            >
              <Input
                {...register("title_ar")}
                {...fieldA11yProps("banner-title-ar", errors.title_ar)}
                dir="rtl"
                maxLength={BANNER_TITLE_MAX}
                className="h-10 bg-background"
              />
            </LabeledField>

            <LabeledField
              id="banner-title-en"
              label={t("titleEn.label")}
              error={errors.title_en}
            >
              <Input
                {...register("title_en")}
                {...fieldA11yProps("banner-title-en", errors.title_en)}
                dir="ltr"
                maxLength={BANNER_TITLE_MAX}
                className="h-10 bg-background"
              />
            </LabeledField>
          </div>
          <p className="-mt-3 text-xs text-muted-foreground">
            {t("title.hint")}
          </p>

          <LabeledField
            required
            id="banner-link"
            label={t("link.label")}
            error={errors.link}
          >
            <Input
              {...register("link")}
              {...fieldA11yProps("banner-link", errors.link)}
              dir="ltr"
              placeholder="https://dallalhoolee.com/sell-gold"
              className="h-10 bg-background"
            />
            <p className="text-xs text-muted-foreground">{t("link.hint")}</p>
          </LabeledField>

          <div className="grid gap-5 sm:grid-cols-2">
            <LabeledField
              id="banner-starts"
              label={t("startsAt.label")}
              error={errors.starts_at}
            >
              <Input
                {...register("starts_at")}
                {...fieldA11yProps("banner-starts", errors.starts_at)}
                type="datetime-local"
                dir="ltr"
                className="h-10 bg-background"
              />
            </LabeledField>

            <LabeledField
              id="banner-ends"
              label={t("endsAt.label")}
              error={errors.ends_at}
            >
              <Input
                {...register("ends_at")}
                {...fieldA11yProps("banner-ends", errors.ends_at)}
                type="datetime-local"
                dir="ltr"
                className="h-10 bg-background"
              />
            </LabeledField>
          </div>
          <p className="-mt-3 text-xs text-muted-foreground">
            {t("datesHint")}
          </p>
        </form>

        <Footer form={form} loading={isSubmitting} />
      </DialogContent>
    </Dialog>
  );
}
