import type { Locale } from "./shared";

// The fixed pages the apps read: GET /pages/{slug}?country=
export const PAGE_SLUGS = ["about", "terms", "privacy"] as const;
export type PageSlug = (typeof PAGE_SLUGS)[number];

export type Localized = Record<Locale, string>;

export type StaticPage = {
  id: number;
  slug: PageSlug;
  slug_label: string;
  // ISO code of the country this version is for; empty for the version
  // every country sees
  country: string | null;
  title: Localized;
  body: Localized;
  updated_at: string;
};
