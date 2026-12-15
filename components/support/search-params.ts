import {
  createLoader,
  parseAsBoolean,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import {
  paginationQuery,
  paginationSearchParams,
} from "@/components/common/data-table/search-params";
import {
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  SUPPORT_STATUSES,
} from "@/types/support";

// The inbox's URL: ?status=answered&priority=vip&category=payments
// &assigned=me&overdue=true&page=2. Shared by the server page (loader) and
// the client filters (useQueryStates)

// GET /api/v1/admin/support/tickets?status=. "all" sends no status
export const SUPPORT_STATUS_TABS = [...SUPPORT_STATUSES, "all"] as const;
export type SupportStatusTab = (typeof SUPPORT_STATUS_TABS)[number];

// ?assigned=: the signed-in admin's tickets, or the ones nobody has taken
export const SUPPORT_ASSIGNMENTS = ["me", "none"] as const;
export type SupportAssignment = (typeof SUPPORT_ASSIGNMENTS)[number];

export const supportSearchParams = {
  status: parseAsStringLiteral(SUPPORT_STATUS_TABS).withDefault("open"),
  priority: parseAsStringLiteral(SUPPORT_PRIORITIES),
  category: parseAsStringLiteral(SUPPORT_CATEGORIES),
  assigned: parseAsStringLiteral(SUPPORT_ASSIGNMENTS),
  // Open tickets past their 24 hours
  overdue: parseAsBoolean.withDefault(false),
  ...paginationSearchParams,
};

export type SupportSearchParams = inferParserType<typeof supportSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the status tab): "Clear filters"
export const CLEAR_FILTERS = {
  priority: null,
  category: null,
  assigned: null,
  overdue: null,
  page: null,
} as const;

export const loadSupportSearchParams = createLoader(supportSearchParams);

// Whether a filter narrows the tab, for the empty state
export function hasSupportFilters(params: SupportSearchParams): boolean {
  return (
    params.priority !== null ||
    params.category !== null ||
    params.assigned !== null ||
    params.overdue
  );
}

// URL state → GET /api/v1/admin/support/tickets query
export function supportApiQuery(params: SupportSearchParams) {
  return {
    status: params.status === "all" ? undefined : params.status,
    priority: params.priority ?? undefined,
    category: params.category ?? undefined,
    assigned: params.assigned ?? undefined,
    overdue: params.overdue ? 1 : undefined,
    ...paginationQuery(params),
  };
}
