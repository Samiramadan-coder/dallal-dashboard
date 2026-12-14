import "server-only";

import { getAllCountries } from "@/lib/admin";
import { api, type QueryParams } from "@/lib/api/client";
import { completePagination } from "@/lib/api/pagination";
import type { ReviewRow, ReviewsResponse } from "@/types/reviews";

// One page of reviews, with countries resolved. `query` comes from
// reviewsApiQuery (components/reviews/search-params). reports.view
export async function getReviews(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<ReviewsResponse>("/api/v1/admin/reviews", {
      query,
      next: { tags: ["reviews"] },
    }),
    getAllCountries(),
  ]);

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const reviews: ReviewRow[] = response.data.data.map((review) => ({
    ...review,
    countryInfo: review.country
      ? (byCode.get(review.country.toUpperCase()) ?? null)
      : null,
  }));

  const pagination = completePagination(
    response.data.meta,
    reviews.length,
    query.per_page,
  );

  return { reviews, pagination };
}
