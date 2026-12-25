import type { SearchParams } from "nuqs/server";

import { getAdminCountries, getAllCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { findFlags } from "@/lib/review-flags";
import {
  getAllReviews,
  getReviewBannedWords,
  getReviews,
  rateStores,
  searchReviews,
} from "@/lib/reviews";
import DataPreview from "@/components/reviews/data-preview";
import { ReviewsFilters, ReviewsSearch } from "@/components/reviews/filters";
import RatingsTable from "@/components/reviews/ratings-table";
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

  const [countries, allCountries, { reviews: all, complete }, bannedWords] =
    await Promise.all([
      getAdminCountries(admin),
      getAllCountries(),
      getAllReviews(),
      getReviewBannedWords(),
    ]);

  const byCode = new Map(
    allCountries.map((country) => [country.code.toUpperCase(), country]),
  );
  const countryIds = new Map(
    [...byCode].map(([code, country]) => [code, country.id]),
  );
  const flags = findFlags(all, bannedWords, countryIds);

  // The API can't search or filter by flag: those run over all the reviews
  const { reviews, pagination } =
    complete && (params.q !== "" || params.flag !== "all")
      ? searchReviews(all, params, {
          flags,
          countryCode: countries
            .find((country) => country.id === params.country)
            ?.code.toUpperCase(),
        })
      : await getReviews(reviewsApiQuery(params));

  const rows = reviews.map((review) => ({
    ...review,
    countryInfo: review.country
      ? (byCode.get(review.country.toUpperCase()) ?? null)
      : null,
    // A review newer than the full read is flagged on its own
    signs:
      flags.get(review.id) ??
      findFlags([review], bannedWords, countryIds).get(review.id) ??
      [],
  }));

  const stores = rateStores(all);
  const rated =
    params.store === null
      ? stores
      : stores.filter((store) => store.id === params.store);

  return (
    <div className="flex flex-col gap-5">
      {complete && rated.length > 0 && <RatingsTable stores={rated} />}
      <DataPreview
        reviews={rows}
        meta={pagination}
        filtered={hasReviewFilters(params)}
        // Off when there are too many reviews to search in the dashboard
        search={complete ? <ReviewsSearch /> : undefined}
        toolbar={
          <ReviewsFilters
            countries={countries}
            stores={stores}
            searchable={complete}
          />
        }
        canHandle={can.handle}
        canWarn={admin.permissions.includes("users.sanction")}
      />
    </div>
  );
}
