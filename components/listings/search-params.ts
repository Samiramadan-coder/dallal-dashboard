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
import { SELLER_TYPES } from "@/types/listings";

// The listings table's URL: ?status=paused&country=1&category=gold_jewellery
// &seller_type=store&price_min=500&from=2026-12-01&q=ring&page=2. Shared by the server page (loader) and the client filters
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
  // Title search
  q: parseAsString.withDefault(""),
  seller_type: parseAsStringLiteral(SELLER_TYPES),
  // The current price, in the country's currency
  price_min: parseAsInteger,
  price_max: parseAsInteger,
  // Created between, "Y-m-d"
  from: parseAsString,
  to: parseAsString,
  // "pending": material certificates waiting for a check
  material_status: parseAsStringLiteral(["pending"] as const),
  ...paginationSearchParams,
};

export type ListingsSearchParams = inferParserType<typeof listingsSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the status tab): "Clear filters"
export const CLEAR_FILTERS = {
  country: null,
  category: null,
  q: null,
  seller_type: null,
  price_min: null,
  price_max: null,
  from: null,
  to: null,
  material_status: null,
  page: null,
} as const;

export const loadListingsSearchParams = createLoader(listingsSearchParams);

// Whether a filter narrows the tab, for the empty state
export function hasListingFilters(params: ListingsSearchParams): boolean {
  return (
    params.country !== null ||
    params.category !== null ||
    params.q !== "" ||
    params.seller_type !== null ||
    params.price_min !== null ||
    params.price_max !== null ||
    params.from !== null ||
    params.to !== null ||
    params.material_status !== null
  );
}

// URL state → GET /api/v1/admin/listings query
export function listingsApiQuery(params: ListingsSearchParams) {
  return {
    status: params.status,
    country_id: params.country ?? undefined,
    category: params.category ?? undefined,
    q: params.q || undefined,
    seller_type: params.seller_type ?? undefined,
    price_min: params.price_min ?? undefined,
    price_max: params.price_max ?? undefined,
    from: params.from ?? undefined,
    to: params.to ?? undefined,
    material_status: params.material_status ?? undefined,
    ...paginationQuery(params),
  };
}
