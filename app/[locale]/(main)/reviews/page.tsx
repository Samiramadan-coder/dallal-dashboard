import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { getReviews } from "@/lib/reviews";
import DataPreview from "@/components/reviews/data-preview";
import { ReviewsFilters } from "@/components/reviews/filters";
import {
  hasReviewFilters,
  loadReviewsSearchParams,
  reviewsApiQuery,
} from "@/components/reviews/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The API files reviews under reports; `can.handle` decides whether Hide /
  // Show again show
  const [params, { admin, can }] = await Promise.all([
    loadReviewsSearchParams(searchParams),
    requirePageAccess("reports"),
  ]);

  const [{ reviews, pagination }, countries] = await Promise.all([
    getReviews(reviewsApiQuery(params)),
    getAdminCountries(admin),
  ]);

  const storeName =
    params.store !== null ? (reviews[0]?.store?.name ?? null) : null;

  return (
    <DataPreview
      reviews={reviews}
      meta={pagination}
      filtered={hasReviewFilters(params)}
      toolbar={
        <ReviewsFilters countries={countries} storeName={storeName} />
      }
      canHandle={can.handle}
    />
  );
}
