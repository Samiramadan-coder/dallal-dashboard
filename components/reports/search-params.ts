import {
  createLoader,
  parseAsBoolean,
  parseAsInteger,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import {
  paginationQuery,
  paginationSearchParams,
} from "@/components/common/data-table/search-params";
import {
  REPORT_REASONS,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
} from "@/types/reports";

// The reports table's URL: ?status=in_review&type=listing&reason=scam_price
// &country=1&mine=true&user=7&page=2. Shared by the server page (loader) and
// the client filters (useQueryStates)

// GET /api/v1/admin/reports?status=. The new ones come first; "all" is every
// status
export const REPORT_STATUS_TABS = [...REPORT_STATUSES, "all"] as const;
export type ReportStatusTab = (typeof REPORT_STATUS_TABS)[number];

export const reportsSearchParams = {
  status: parseAsStringLiteral(REPORT_STATUS_TABS).withDefault("open"),
  // What was reported
  type: parseAsStringLiteral(REPORT_TARGET_TYPES),
  reason: parseAsStringLiteral(REPORT_REASONS),
  // The country's id
  country: parseAsInteger,
  // Assigned to the signed-in admin only
  mine: parseAsBoolean.withDefault(false),
  // Reports against one account
  user: parseAsInteger,
  ...paginationSearchParams,
};

export type ReportsSearchParams = inferParserType<typeof reportsSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the status tab): "Clear filters"
export const CLEAR_FILTERS = {
  type: null,
  reason: null,
  country: null,
  mine: null,
  user: null,
  page: null,
} as const;

export const loadReportsSearchParams = createLoader(reportsSearchParams);

// Whether a filter narrows the tab, for the empty state
export function hasReportFilters(params: ReportsSearchParams): boolean {
  return (
    params.type !== null ||
    params.reason !== null ||
    params.country !== null ||
    params.mine ||
    params.user !== null
  );
}

// URL state → GET /api/v1/admin/reports query. No status means "open" to the
// API, so "all" is sent as is
export function reportsApiQuery(params: ReportsSearchParams) {
  return {
    status: params.status,
    target_type: params.type ?? undefined,
    reason: params.reason ?? undefined,
    country_id: params.country ?? undefined,
    assigned: params.mine ? "me" : undefined,
    target_user_id: params.user ?? undefined,
    ...paginationQuery(params),
  };
}
