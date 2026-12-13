import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
import type { Listing, ListingRow, ListingsResponse } from "@/types/listings";

// The API sends media as "/storage/…" paths on its own host
function absolute(url: string): string;
function absolute(url: string | null): string | null;
function absolute(url: string | null) {
  if (!url || /^https?:\/\//.test(url)) return url;
  const base = process.env.NEXT_PUBLIC_API_URL ?? "";
  return `${base.replace(/\/+$/, "")}/${url.replace(/^\/+/, "")}`;
}

export function withAbsoluteMedia<T extends Pick<Listing, "media">>(
  listing: T,
): T {
  return {
    ...listing,
    media: (listing.media ?? []).map((item) => ({
      ...item,
      url: absolute(item.url),
      thumb_url: absolute(item.thumb_url),
    })),
  };
}

// One page of listings, with countries resolved. `query` comes from
// listingsApiQuery (components/listings/search-params)
export async function getListings(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<ListingsResponse>("/api/v1/admin/listings", {
      query,
      next: { tags: ["listings"] },
    }),
    getAllCountries(),
  ]);

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const listings: ListingRow[] = response.data.data.map((listing) => ({
    ...withAbsoluteMedia(listing),
    countryInfo: listing.country
      ? (byCode.get(listing.country.toUpperCase()) ?? null)
      : null,
  }));

  const pagination = completePagination(
    response.data.meta,
    listings.length,
    query.per_page,
  );

  return { listings, pagination };
}
