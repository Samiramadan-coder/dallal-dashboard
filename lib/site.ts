import "server-only";

import { api } from "@/lib/api/client";
import { getAdminCountries, getCurrentAdmin } from "@/lib/admin";
import { ForbiddenError } from "@/lib/api/errors";
import { getCategories } from "@/lib/categories";
import type { Category } from "@/types/categories";
import type { ApiResponse } from "@/types/shared";
import type {
  Banner,
  CampaignsResponse,
  FeaturedCategories,
  FeaturedCategory,
  HomeBlocks,
  SeoMeta,
  SeoPage,
} from "@/types/site";

// Reads of the Site & marketing module. marketing.view

// The API sends images as "/storage/…" paths on its own host
function absolute(url: string): string;
function absolute(url: string | null): string | null;
function absolute(url: string | null) {
  if (!url || /^https?:\/\//.test(url)) return url;
  const base = process.env.NEXT_PUBLIC_API_URL ?? "";
  return `${base.replace(/\/+$/, "")}/${url.replace(/^\/+/, "")}`;
}

const bySort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort;

// The countries the admin works on, and the one the tab shows: ?country=
// when it is one of them, else the first. `country` is undefined when the
// admin has none
export async function getSiteCountry(param: string | undefined) {
  const countries = await getAdminCountries(await getCurrentAdmin());
  const country =
    countries.find((c) => c.code.toUpperCase() === param?.toUpperCase()) ??
    countries[0];
  return { countries, country };
}

export async function getHomeBlocks(country: string): Promise<HomeBlocks> {
  const response = await api.get<ApiResponse<HomeBlocks>>(
    "/api/v1/admin/site/blocks",
    { query: { country }, next: { tags: ["site-blocks"] } },
  );
  return {
    ...response.data,
    blocks: response.data.blocks.toSorted(bySort),
  };
}

export async function getBanners(country: string): Promise<Banner[]> {
  const response = await api.get<ApiResponse<Banner[]>>(
    "/api/v1/admin/site/banners",
    { query: { country }, next: { tags: ["site-banners"] } },
  );
  return response.data.toSorted(bySort).map((banner) => ({
    ...banner,
    image_url: absolute(banner.image_url),
    image_ar_url: absolute(banner.image_ar_url),
    image_en_url: absolute(banner.image_en_url),
  }));
}

export async function getFeaturedCategories(
  country: string,
): Promise<FeaturedCategory[]> {
  const response = await api.get<ApiResponse<FeaturedCategories>>(
    "/api/v1/admin/site/featured-categories",
    { query: { country }, next: { tags: ["site-featured-categories"] } },
  );
  return response.data.categories.toSorted(bySort).map((category) => ({
    ...category,
    image_url: absolute(category.image_url),
  }));
}

// The categories that can be featured: active ones only, since the API
// refuses the rest. Empty without catalog.view, so the tab can still
// reorder or remove the current ones
export async function getFeaturableCategories(): Promise<
  Pick<Category, "key" | "name">[]
> {
  try {
    const categories = await getCategories();
    return categories
      .filter((category) => category.is_active)
      .map(({ key, name }) => ({ key, name }));
  } catch (error) {
    if (error instanceof ForbiddenError) return [];
    throw error;
  }
}

// The API pages campaigns by 25. Reads up to 4 pages; the table says when
// there are more
const CAMPAIGNS_MAX_PAGES = 4;

export async function getCampaigns() {
  const fetchPage = (page: number) =>
    api.get<CampaignsResponse>("/api/v1/admin/marketing/campaigns", {
      query: { page },
      next: { tags: ["campaigns"] },
    });

  const first = await fetchPage(1);
  const { last_page, total } = first.data.meta;
  const pages = Math.max(1, Math.min(last_page, CAMPAIGNS_MAX_PAGES));
  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, index) => fetchPage(index + 2)),
  );

  return {
    campaigns: [first, ...rest].flatMap((response) => response.data.data),
    total,
  };
}

// Every page with its meta, for every country and per country
export async function getSeoPages(): Promise<SeoPage[]> {
  const response = await api.get<ApiResponse<SeoPage[]>>(
    "/api/v1/admin/site/seo",
    { next: { tags: ["site-seo"] } },
  );
  const withImage = (meta: SeoMeta): SeoMeta => ({
    ...meta,
    og_image_url: absolute(meta.og_image_url),
  });
  return response.data.map((page) => ({
    ...page,
    global: page.global && withImage(page.global),
    countries: page.countries.map(withImage),
  }));
}
