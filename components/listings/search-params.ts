import {
  createLoader,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import {
  paginationQuery,
  paginationSearchParams,
} from "@/components/common/data-table/search-params";

// The listings table's URL: ?status=paused&country=1&category=gold_jewellery
// &page=2. Shared by the server page (loader) and the client filters
// (useQueryStates)

// GET /api/v1/admin/listings?status=. The review queue comes first: it's
// what the page is for
export const LISTING_STATUS_TABS = [
  "under_review",
  "active",
  "rejected",
  "reserved",
  "paused",
  "expired",
  "sold",
  "draft",
] as const;
export type ListingStatusTab = (typeof LISTING_STATUS_TABS)[number];

export const listingsSearchParams = {
  status: parseAsStringLiteral(LISTING_STATUS_TABS).withDefault("under_review"),
  // The country's id (the API filters by country_id)
  country: parseAsInteger,
  // The category's key ("gold_jewellery")
  category: parseAsString,
  ...paginationSearchParams,
};

export type ListingsSearchParams = inferParserType<typeof listingsSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the status tab): "Clear filters"
export const CLEAR_FILTERS = {
  country: null,
  category: null,
  page: null,
} as const;

export const loadListingsSearchParams = createLoader(listingsSearchParams);

// Whether a filter narrows the tab, for the empty state
export function hasListingFilters(params: ListingsSearchParams): boolean {
  return params.country !== null || params.category !== null;
}

// URL state → GET /api/v1/admin/listings query
export function listingsApiQuery(params: ListingsSearchParams) {
  return {
    status: params.status,
    country_id: params.country ?? undefined,
    category: params.category ?? undefined,
    ...paginationQuery(params),
  };
}
