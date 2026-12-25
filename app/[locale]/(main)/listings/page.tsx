import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { getCategoryOptions, getListings } from "@/lib/listings";
import { requirePageAccess } from "@/lib/permissions";
import DataPreview from "@/components/listings/data-preview";
import { ListingsFilters, ListingsSearch } from "@/components/listings/filters";
import {
  hasListingFilters,
  listingsApiQuery,
  loadListingsSearchParams,
} from "@/components/listings/search-params";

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
      search={<ListingsSearch />}
      toolbar={
        <ListingsFilters countries={countries} categories={categories} />
      }
      categories={categories}
      canReview={can.review}
      canEdit={can.edit}
    />
  );
}
