import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { getCategoryOptions } from "@/lib/listings";
import { requirePageAccess } from "@/lib/permissions";
import { getCityOptions, getSellRequests } from "@/lib/sell-requests";
import DataPreview from "@/components/sell-requests/data-preview";
import { SellRequestsFilters } from "@/components/sell-requests/filters";
import {
  hasSellRequestFilters,
  loadSellRequestsSearchParams,
  sellRequestsApiQuery,
} from "@/components/sell-requests/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required listings.view (the API has no section of its
  // own for sell requests); `can.review` decides whether Approve / Reject show
  const [params, { admin, can }] = await Promise.all([
    loadSellRequestsSearchParams(searchParams),
    requirePageAccess("listings"),
  ]);

  const [{ sellRequests, pagination }, countries, categories] =
    await Promise.all([
      getSellRequests(sellRequestsApiQuery(params)),
      getAdminCountries(admin),
      getCategoryOptions(),
    ]);

  // Cities are offered for the chosen country, or the admin's only one
  const countryId =
    params.country ?? (countries.length === 1 ? countries[0].id : null);
  const cities = countryId !== null ? await getCityOptions(countryId) : [];

  return (
    <DataPreview
      sellRequests={sellRequests}
      meta={pagination}
      status={params.status}
      filtered={hasSellRequestFilters(params)}
      toolbar={
        <SellRequestsFilters
          countries={countries}
          cities={cities}
          categories={categories}
        />
      }
      canReview={can.review}
    />
  );
}
