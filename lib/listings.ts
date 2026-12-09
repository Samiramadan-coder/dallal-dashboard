import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import type { Pagination } from "@/types/shared";
import type { Listing, ListingRow, ListingsResponse } from "@/types/listings";

// The API sends media as "/storage/…" paths on its own host
function absolute(url: string): string;
function absolute(url: string | null): string | null;
function absolute(url: string | null) {
  if (!url || /^https?:\/\//.test(url)) return url;
  const base = process.env.NEXT_PUBLIC_API_URL ?? "";
  return `${base.replace(/\/+$/, "")}/${url.replace(/^\/+/, "")}`;
}

function withAbsoluteMedia<T extends Pick<Listing, "media">>(listing: T): T {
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

  // Like the stores list, the meta has only current_page, last_page and
  // total: the table needs the page size, and from / to follow from it
  const meta = response.data.meta;
  const perPage = meta.per_page ?? Number(query.per_page ?? 20);
  const from =
    meta.from ?? (listings.length ? (meta.current_page - 1) * perPage + 1 : 0);
  const pagination: Pagination = {
    ...meta,
    per_page: perPage,
    from,
    to: meta.to ?? (listings.length ? from + listings.length - 1 : 0),
  };

  return { listings, pagination };
}
