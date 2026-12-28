import {
  createLoader,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import { paginationSearchParams } from "@/components/common/data-table/search-params";

// The deals table's URL: ?view=offers&q=ring&status=reserved&country=1
// &page=2, plus &open=deal-33 for the open drawer. Shared by the server page
// (loader) and the client filters

export const DEAL_VIEWS = ["all", "offers", "deals", "auto"] as const;

export const DEAL_SOURCES = [
  "store_listing",
  "individual_listing",
  "sell_request",
] as const;

// Offers, listing deals, then sell-request deals
export const DEAL_STATUSES = [
  "pending",
  "held",
  "rejected",
  "withdrawn",
  "expired",
  "reserved",
  "sold",
  "completed",
  "closed",
  "cancelled",
  "appointment_pending",
  "appointment_set",
  "price_set",
  "purchased",
] as const;

// The API takes up to 100 characters
export const SEARCH_MAX = 100;

export const dealsSearchParams = {
  view: parseAsStringLiteral(DEAL_VIEWS).withDefault("all"),
  // The listing's title, a store or a person
  q: parseAsString.withDefault(""),
  source: parseAsStringLiteral(DEAL_SOURCES),
  status: parseAsStringLiteral(DEAL_STATUSES),
  // The country's id
  country: parseAsInteger,
  // The deals of one store
  store: parseAsInteger,
  // YYYY-MM-DD
  from: parseAsString,
  to: parseAsString,
  // The row open in the drawer: "offer-38" or "deal-33"
  open: parseAsString,
  ...paginationSearchParams,
};

export type DealsSearchParams = inferParserType<typeof dealsSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the tab): "Clear filters"
export const CLEAR_FILTERS = {
  q: null,
  source: null,
  status: null,
  country: null,
  store: null,
  from: null,
  to: null,
  page: null,
} as const;

export const loadDealsSearchParams = createLoader(dealsSearchParams);

// Whether a filter narrows the tab, for the empty state
export function hasDealFilters(params: DealsSearchParams): boolean {
  return (
    params.q !== "" ||
    params.source !== null ||
    params.status !== null ||
    params.country !== null ||
    params.store !== null ||
    params.from !== null ||
    params.to !== null
  );
}

// URL state → GET /api/v1/admin/deals query
export function dealsApiQuery(params: DealsSearchParams) {
  return {
    type:
      params.view === "offers"
        ? "offer"
        : params.view === "deals"
          ? "deal"
          : undefined,
    auto_closed: params.view === "auto" ? 1 : undefined,
    q: params.q.slice(0, SEARCH_MAX) || undefined,
    source: params.source ?? undefined,
    status: params.status ?? undefined,
    country_id: params.country ?? undefined,
    store_id: params.store ?? undefined,
    from: params.from ?? undefined,
    to: params.to ?? undefined,
    page: Math.max(1, params.page),
  };
}
