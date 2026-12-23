import z from "zod";

import type { ApiResponse, PartialPagination, T } from "./shared";

// Shapes of the admin Site & marketing module (DH-159), as Apidog
// documents them. Read with marketing.view, changed with marketing.edit

// GET /admin/site/blocks?country=: every block of the home page, in order.
// `source` is "default" until the country gets an order of its own
export type HomeBlock = {
  key: string;
  // Translated (Accept-Language)
  label: string;
  enabled: boolean;
  sort: number;
};

export type HomeBlocks = {
  country: string;
  source: "default" | "country" | (string & {});
  blocks: HomeBlock[];
};

export const BANNER_STATES = ["active", "scheduled", "ended"] as const;
export type BannerState = (typeof BANNER_STATES)[number];

// GET /admin/site/banners?country=, in order. Images are "/storage/…"
// paths on the API host (made absolute by lib/site). The API has no title
// yet (QA on DH-159 asks for one, for the alt text)
export type Banner = {
  id: number;
  country: string;
  // The Arabic image; the English one falls back to it
  image_url: string;
  image_ar_url: string;
  image_en_url: string | null;
  // A web URL, a site path ("/market") or an app link ("dallal://market")
  link: string;
  starts_at: string | null;
  ends_at: string | null;
  sort: number;
  state: BannerState | (string & {});
  state_label: string;
  updated_at: string;
};

// Banners take at most this much per image (PNG / JPG / WebP)
export const BANNER_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const BANNER_IMAGE_TYPES = "image/png,image/jpeg,image/webp";

// An image field: the current URL, a newly picked file, or "" for none
const bannerImage = z.union([z.string(), z.instanceof(Blob)]);

// The banner dialog. Dates are datetime-local values ("2026-12-22T09:00"),
// "" for none. `t` gets keys under Site.banners.form
export const bannerSchema = (t: T) =>
  z
    .object({
      image_ar: bannerImage,
      image_en: bannerImage,
      link: z.string().trim().min(1, t("link.required")),
      starts_at: z.string(),
      ends_at: z.string(),
    })
    .superRefine((values, ctx) => {
      if (values.image_ar === "") {
        ctx.addIssue({
          code: "custom",
          path: ["image_ar"],
          message: t("imageAr.required"),
        });
      }
      for (const field of ["image_ar", "image_en"] as const) {
        const value = values[field];
        if (value instanceof Blob && value.size > BANNER_IMAGE_MAX_BYTES) {
          ctx.addIssue({
            code: "custom",
            path: [field],
            message: t("image.tooLarge"),
          });
        }
      }
      if (
        values.starts_at &&
        values.ends_at &&
        new Date(values.ends_at) <= new Date(values.starts_at)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["ends_at"],
          message: t("endsAt.beforeStart"),
        });
      }
    });

export type BannerFormValues = z.infer<ReturnType<typeof bannerSchema>>;

// GET /admin/site/featured-categories?country=, in order
export type FeaturedCategory = {
  key: string;
  name: string;
  icon: string;
  image_url: string | null;
  is_active: boolean;
  sort: number;
};

export type FeaturedCategories = {
  country: string;
  categories: FeaturedCategory[];
};

// PUT /admin/site/featured-categories takes at most this many
export const FEATURED_CATEGORIES_MAX = 20;

// GET /admin/marketing/campaigns. Sign-ups are counted when the register
// call carries the campaign code
export type Campaign = {
  id: number;
  // utm_campaign; lowercase a-z 0-9 _ -, unique
  code: string;
  name: string;
  utm_source: string;
  utm_medium: string;
  // null: every country
  country: string | null;
  // "utm_source=…&utm_medium=…&utm_campaign=…", ready to add to a link
  query: string;
  signups_count: number;
  created_at: string;
};

export const CAMPAIGN_CODE_PATTERN = /^[a-z0-9_-]+$/;

// The country select's value for "every country" (a select item can't
// hold "")
export const ALL_COUNTRIES = "all";

// The new-campaign dialog. `t` gets keys under Site.campaigns.form
export const campaignSchema = (t: T) =>
  z.object({
    // Lowercased before checking, as the API does
    code: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, t("code.required"))
      .regex(CAMPAIGN_CODE_PATTERN, t("code.invalid")),
    name: z.string().trim().min(1, t("name.required")),
    utm_source: z.string().trim().min(1, t("source.required")),
    utm_medium: z.string().trim().min(1, t("medium.required")),
    country: z.string().min(1, t("country.required")),
  });

export type CampaignFormValues = z.infer<ReturnType<typeof campaignSchema>>;

export type CampaignInput = {
  code: string;
  name: string;
  utm_source: string;
  utm_medium: string;
  country?: string;
};

export type CampaignsResponse = ApiResponse<{
  data: Campaign[];
  meta: PartialPagination;
}>;
