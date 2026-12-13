import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { getCategories } from "@/lib/categories";
import { ForbiddenError } from "@/lib/api/errors";
import { getListings } from "@/lib/listings";
import { requirePageAccess } from "@/lib/permissions";
import DataPreview from "@/components/listings/data-preview";
import {
  ListingsFilters,
  type CategoryOption,
} from "@/components/listings/filters";
import {
  hasListingFilters,
  listingsApiQuery,
  loadListingsSearchParams,
} from "@/components/listings/search-params";

// The category filter and "Change category" need the catalog; without
// access to it, neither shows
async function getCategoryOptions(): Promise<CategoryOption[]> {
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

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required listings.view; `can.review` decides whether
  // Approve / Reject show
  const [params, { admin, can }] = await Promise.all([
    loadListingsSearchParams(searchParams),
    requirePageAccess("listings"),
  ]);

  const [{ listings, pagination }, countries, categories] = await Promise.all([
    getListings(listingsApiQuery(params)),
    getAdminCountries(admin),
    getCategoryOptions(),
  ]);

  return (
    <DataPreview
      listings={listings}
      meta={pagination}
      status={params.status}
      filtered={hasListingFilters(params)}
      toolbar={
        <ListingsFilters countries={countries} categories={categories} />
      }
      categories={categories}
      canReview={can.review}
      canEdit={can.edit}
    />
  );
}
