"use server";

import { runWrite, type WriteResult } from "@/lib/api/action";
import { api } from "@/lib/api/client";
import type { CampaignInput } from "@/types/site";

// Changes to the Site & marketing module. Every one is audited.
// marketing.edit

async function run(
  tag: string,
  call: () => Promise<unknown>,
): Promise<WriteResult> {
  return runWrite([tag, "audit-logs"], call);
}

// Every block of the country, in the new order, each on or off
export async function saveHomeBlocks(
  country: string,
  blocks: { key: string; enabled: boolean }[],
) {
  return run("site-blocks", () =>
    api.put("/api/v1/admin/site/blocks", { country, blocks }),
  );
}

// Creates a banner, or updates the one with `id` (only the fields sent).
// FormData since the images are files; the form builds it with toFormData
export async function saveBanner(formData: FormData, id?: number) {
  return run("site-banners", () =>
    api.post(
      id ? `/api/v1/admin/site/banners/${id}` : "/api/v1/admin/site/banners",
      formData,
    ),
  );
}

export async function deleteBanner(id: number) {
  return run("site-banners", () =>
    api.delete(`/api/v1/admin/site/banners/${id}`),
  );
}

// Every banner of the country, once, in the new order
export async function orderBanners(country: string, ids: number[]) {
  return run("site-banners", () =>
    api.put("/api/v1/admin/site/banners/order", { country, ids }),
  );
}

// Category keys in order; the API answers 422 with `data.unknown` for keys
// that don't exist or are switched off
export async function saveFeaturedCategories(
  country: string,
  categories: string[],
) {
  return run("site-featured-categories", () =>
    api.put("/api/v1/admin/site/featured-categories", {
      country,
      categories,
    }),
  );
}

export async function createCampaign(input: CampaignInput) {
  return run("campaigns", () =>
    api.post("/api/v1/admin/marketing/campaigns", input),
  );
}

// Saves a page's meta for one country, or for every country without
// `country`. FormData (the API's multipart POST), so a share image can go
// with the texts; the form builds it with toFormData
export async function saveSeo(page: string, formData: FormData) {
  return run("site-seo", () =>
    api.post(`/api/v1/admin/site/seo/${encodeURIComponent(page)}`, formData),
  );
}

// Removes a country's own meta, so the values for every country apply
// again there
export async function deleteSeo(id: number) {
  return run("site-seo", () => api.delete(`/api/v1/admin/site/seo/${id}`));
}
