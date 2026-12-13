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

// The stores table's URL: ?status=suspended&q=gold&country=1&city=4&page=2. Shared
// by the server page (loader) and the client filters (useQueryStates)

// GET /api/v1/admin/stores?status=; "all" sends nothing. The API refuses
// any other value
export const STORE_STATUS_TABS = [
  "all",
  "active",
  "suspended",
  "unavailable",
  "closed",
] as const;
export type StoreStatusTab = (typeof STORE_STATUS_TABS)[number];

export const storesSearchParams = {
  status: parseAsStringLiteral(STORE_STATUS_TABS).withDefault("all"),
  q: parseAsString.withDefault(""),
  // The country's id (the API filters by country_id)
  country: parseAsInteger,
  // The city's id (city_id); offered once a country is known
  city: parseAsInteger,
  ...paginationSearchParams,
};

export type StoresSearchParams = inferParserType<typeof storesSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the status tab): "Clear filters"
export const CLEAR_FILTERS = {
  q: null,
  country: null,
  city: null,
  page: null,
} as const;

export const loadStoresSearchParams = createLoader(storesSearchParams);

// Whether anything narrows the list, for the empty state
export function hasStoreFilters(params: StoresSearchParams): boolean {
  return (
    params.status !== "all" ||
    params.q.trim() !== "" ||
    params.country !== null ||
    params.city !== null
  );
}

// URL state → GET /api/v1/admin/stores query
export function storesApiQuery(params: StoresSearchParams) {
  const q = params.q.trim();
  return {
    q: q || undefined,
    status: params.status === "all" ? undefined : params.status,
    country_id: params.country ?? undefined,
    city_id: params.city ?? undefined,
    ...paginationQuery(params),
  };
}
