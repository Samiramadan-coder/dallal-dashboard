import {
  createLoader,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import { paginationSearchParams } from "@/components/common/data-table/search-params";
import { BOOST_TYPES } from "@/types/boosts";

// The boosts page's URL: ?view=credits&q=gold&type=pinned&status=active
// &country=1&page=2

export const BOOST_VIEWS = ["boosts", "credits"] as const;

export const BOOST_STATUSES = [
  "pending_payment",
  "active",
  "done",
  "expired",
  "failed",
  "cancelled",
] as const;

export const BOOST_PAYMENTS = [
  "credits",
  "free_featured",
  "card",
  "apple",
  "google",
  "grant",
] as const;

// The API takes up to 100 characters
export const SEARCH_MAX = 100;

export const boostsSearchParams = {
  view: parseAsStringLiteral(BOOST_VIEWS).withDefault("boosts"),
  q: parseAsString.withDefault(""),
  type: parseAsStringLiteral(BOOST_TYPES),
  status: parseAsStringLiteral(BOOST_STATUSES),
  pay: parseAsStringLiteral(BOOST_PAYMENTS),
  // The country's id
  country: parseAsInteger,
  // YYYY-MM-DD
  from: parseAsString,
  to: parseAsString,
  ...paginationSearchParams,
};

export type BoostsSearchParams = inferParserType<typeof boostsSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the tab): "Clear filters"
export const CLEAR_FILTERS = {
  q: null,
  type: null,
  status: null,
  pay: null,
  country: null,
  from: null,
  to: null,
  page: null,
} as const;

export const loadBoostsSearchParams = createLoader(boostsSearchParams);

export function hasBoostFilters(params: BoostsSearchParams): boolean {
  const shared = params.q !== "" || params.country !== null;
  if (params.view === "credits") return shared;
  return (
    shared ||
    params.type !== null ||
    params.status !== null ||
    params.pay !== null ||
    params.from !== null ||
    params.to !== null
  );
}

const base = (params: BoostsSearchParams) => ({
  q: params.q.slice(0, SEARCH_MAX) || undefined,
  country_id: params.country ?? undefined,
  page: Math.max(1, params.page),
});

// URL state → GET /api/v1/admin/boosts query
export function boostsApiQuery(params: BoostsSearchParams) {
  return {
    ...base(params),
    type: params.type ?? undefined,
    status: params.status ?? undefined,
    pay_with: params.pay ?? undefined,
    from: params.from ?? undefined,
    to: params.to ?? undefined,
  };
}

// The summary takes the country and the dates only
export function summaryApiQuery(params: BoostsSearchParams) {
  return {
    country_id: params.country ?? undefined,
    from: params.from ?? undefined,
    to: params.to ?? undefined,
  };
}

export const creditsApiQuery = base;
