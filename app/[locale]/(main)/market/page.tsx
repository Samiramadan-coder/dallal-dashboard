import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { getCategoryOptions, getListings } from "@/lib/listings";
import { hasPermission, requirePageAccess } from "@/lib/permissions";
import DataPreview from "@/components/listings/data-preview";
import { ListingsFilters, ListingsSearch } from "@/components/listings/filters";
import {
  hasListingFilters,
  listingsApiQuery,
  loadListingsSearchParams,
} from "@/components/listings/search-params";

// The listings review, narrowed to what individuals sell
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required listings.view
  const [loaded, { admin, can }] = await Promise.all([
    loadListingsSearchParams(searchParams),
    requirePageAccess("listings"),
  ]);
  // Fixed here, whatever the URL says
  const params = { ...loaded, seller_type: null };

  const [{ listings, pagination }, countries, categories] = await Promise.all([
    getListings({ ...listingsApiQuery(params), seller_type: "individual" }),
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
        <ListingsFilters
          countries={countries}
          categories={categories}
          hideSellerType
        />
      }
      categories={categories}
      canReview={can.review}
      canEdit={can.edit}
      canConvert={hasPermission(admin.permissions, "users.edit")}
    />
  );
}
