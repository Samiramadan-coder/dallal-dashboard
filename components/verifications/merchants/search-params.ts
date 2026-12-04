import {
  createLoader,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import {
  paginationQuery,
  paginationSearchParams,
} from "@/components/common/data-table/search-params";

// The merchant applications table's URL: ?tab=needs_info&page=2. Shared by
// the server page (loader) and the client tabs (useQueryStates)

// GET /api/v1/admin/store-applications?tab=. "new" (submitted) is the
// queue; new and under_review come oldest first, with waiting_hours
export const MERCHANT_TABS = [
  "new",
  "under_review",
  "needs_info",
  "approved",
  "rejected",
  "all",
] as const;
export type MerchantTab = (typeof MERCHANT_TABS)[number];

// Spread into a tab change: a new tab starts from page 1
export const RESET_PAGE = { page: null } as const;

export const merchantsSearchParams = {
  tab: parseAsStringLiteral(MERCHANT_TABS).withDefault("new"),
  ...paginationSearchParams,
};

export type MerchantsSearchParams = inferParserType<
  typeof merchantsSearchParams
>;

export const loadMerchantsSearchParams = createLoader(merchantsSearchParams);

// URL state → GET /api/v1/admin/store-applications query
export function merchantsApiQuery(params: MerchantsSearchParams) {
  return {
    tab: params.tab,
    ...paginationQuery(params),
  };
}

// The tabs that wait on us, so the table shows the SLA
export function isQueueTab(tab: MerchantTab): boolean {
  return tab === "new" || tab === "under_review";
}
