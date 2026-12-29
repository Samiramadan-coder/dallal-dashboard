import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { getCategories } from "@/lib/categories";
import { ForbiddenError } from "@/lib/api/errors";
import { completePagination } from "@/lib/api/pagination";
import { countryLookup } from "@/lib/country-lookup";
import { absoluteUrl } from "@/lib/media";
import type { Listing, ListingRow, ListingsResponse } from "@/types/listings";

export function withAbsoluteMedia<T extends Pick<Listing, "media">>(
  listing: T,
): T {
  return {
    ...listing,
    media: (listing.media ?? []).map((item) => ({
      ...item,
      url: absoluteUrl(item.url),
      thumb_url: absoluteUrl(item.thumb_url),
    })),
  };
}

// The category filter and "Change category" need the catalog; without
// access to it, neither shows
export async function getCategoryOptions() {
  try {
    const categories = await getCategories();
    return categories.map(({ id, key, name, audience }) => ({
      id,
      key,
      name,
      audience,
    }));
  } catch (error) {
    if (error instanceof ForbiddenError) return [];
    throw error;
  }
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

  const countryOf = countryLookup(countries);

  const listings: ListingRow[] = response.data.data.map((listing) => ({
    ...withAbsoluteMedia(listing),
    countryInfo: countryOf(listing.country),
  }));

  const pagination = completePagination(
    response.data.meta,
    listings.length,
    query.per_page,
  );

  return { listings, pagination };
}
