import {
  createLoader,
  parseAsInteger,
  parseAsNumberLiteral,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import {
  paginationQuery,
  paginationSearchParams,
} from "@/components/common/data-table/search-params";
import { REVIEW_FLAGS } from "@/types/reviews";

// The reviews table's URL: ?visibility=hidden&country=1&rating=2&store=4
// &seller=7&page=2. Shared by the server page (loader) and the client filters
// (useQueryStates)

// GET /api/v1/admin/reviews?hidden=. "all" sends nothing
export const REVIEW_VISIBILITY_TABS = ["visible", "hidden", "all"] as const;
export type ReviewVisibility = (typeof REVIEW_VISIBILITY_TABS)[number];

export const FLAG_OPTIONS = ["all", ...REVIEW_FLAGS] as const;

// ?max_rating=: up to this many stars
export const MAX_RATINGS = [1, 2, 3, 4] as const;

export const reviewsSearchParams = {
  // Store, reviewer or text
  q: parseAsString.withDefault(""),
  flag: parseAsStringLiteral(FLAG_OPTIONS).withDefault("all"),
  visibility: parseAsStringLiteral(REVIEW_VISIBILITY_TABS).withDefault(
    "visible",
  ),
  // The country's id
  country: parseAsInteger,
  rating: parseAsNumberLiteral(MAX_RATINGS),
  // One store's, or one individual seller's, reviews
  store: parseAsInteger,
  seller: parseAsInteger,
  ...paginationSearchParams,
};

export type ReviewsSearchParams = inferParserType<typeof reviewsSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the visibility tab): "Clear filters"
export const CLEAR_FILTERS = {
  q: null,
  flag: null,
  country: null,
  rating: null,
  store: null,
  seller: null,
  page: null,
} as const;

export const loadReviewsSearchParams = createLoader(reviewsSearchParams);

// Whether a filter narrows the tab, for the empty state
export function hasReviewFilters(params: ReviewsSearchParams): boolean {
  return (
    params.q !== "" ||
    params.flag !== "all" ||
    params.country !== null ||
    params.rating !== null ||
    params.store !== null ||
    params.seller !== null
  );
}

const HIDDEN: Record<ReviewVisibility, number | undefined> = {
  visible: 0,
  hidden: 1,
  all: undefined,
};

// URL state → GET /api/v1/admin/reviews query
export function reviewsApiQuery(params: ReviewsSearchParams) {
  return {
    hidden: HIDDEN[params.visibility],
    country_id: params.country ?? undefined,
    max_rating: params.rating ?? undefined,
    store_id: params.store ?? undefined,
    seller_user_id: params.seller ?? undefined,
    ...paginationQuery(params),
  };
}
