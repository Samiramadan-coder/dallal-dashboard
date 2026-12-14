import {
  createLoader,
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import {
  paginationQuery,
  paginationSearchParams,
} from "@/components/common/data-table/search-params";

// The sell requests table's URL: ?status=open&country=1&city=3
// &category=gold_jewellery&flagged=true&user=7&page=2. Shared by the server
// page (loader) and the client filters (useQueryStates)

// GET /api/v1/admin/sell-requests?status=. The review queue comes first;
// "all" sends no status
export const SELL_REQUEST_STATUS_TABS = [
  "under_review",
  "open",
  "rejected",
  "cancelled",
  "expired",
  "all",
] as const;
export type SellRequestStatusTab = (typeof SELL_REQUEST_STATUS_TABS)[number];

export const sellRequestsSearchParams = {
  status: parseAsStringLiteral(SELL_REQUEST_STATUS_TABS).withDefault(
    "under_review",
  ),
  // The country's and city's ids
  country: parseAsInteger,
  city: parseAsInteger,
  // The category's key ("gold_jewellery")
  category: parseAsString,
  // Possible hidden merchants only
  flagged: parseAsBoolean.withDefault(false),
  // One seller's requests
  user: parseAsInteger,
  ...paginationSearchParams,
};

export type SellRequestsSearchParams = inferParserType<
  typeof sellRequestsSearchParams
>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the status tab): "Clear filters"
export const CLEAR_FILTERS = {
  country: null,
  city: null,
  category: null,
  flagged: null,
  user: null,
  page: null,
} as const;

export const loadSellRequestsSearchParams = createLoader(
  sellRequestsSearchParams,
);

// Whether a filter narrows the tab, for the empty state
export function hasSellRequestFilters(
  params: SellRequestsSearchParams,
): boolean {
  return (
    params.country !== null ||
    params.city !== null ||
    params.category !== null ||
    params.flagged ||
    params.user !== null
  );
}

// URL state → GET /api/v1/admin/sell-requests query
export function sellRequestsApiQuery(params: SellRequestsSearchParams) {
  return {
    status: params.status === "all" ? undefined : params.status,
    country_id: params.country ?? undefined,
    city_id: params.city ?? undefined,
    category: params.category ?? undefined,
    // Sent as 1
    flagged: params.flagged || undefined,
    user_id: params.user ?? undefined,
    ...paginationQuery(params),
  };
}
