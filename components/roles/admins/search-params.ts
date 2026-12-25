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

// The admins table's URL: ?status=active&search=sara&page=2.
// The API sorts admins by name and takes no sort, so the table has none
// ?id=3 (from an audit log link) opens that admin's edit dialog; it isn't
// sent to the API.
// Shared by the server page (loader) and the client filters
// (useQueryStates), so both read the URL the same way

export const ADMIN_STATUS_TABS = ["all", "active", "inactive"] as const;
export type AdminStatusTab = (typeof ADMIN_STATUS_TABS)[number];

export const adminsSearchParams = {
  status: parseAsStringLiteral(ADMIN_STATUS_TABS).withDefault("all"),
  search: parseAsString.withDefault(""),
  id: parseAsInteger,
  ...paginationSearchParams,
};

export type AdminsSearchParams = inferParserType<typeof adminsSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

export const loadAdminsSearchParams = createLoader(adminsSearchParams);

// URL state → GET /api/v1/admin/admins query. "all" and an empty search
// send nothing
export function adminsApiQuery(params: AdminsSearchParams) {
  const search = params.search.trim();
  return {
    is_active:
      params.status === "all" ? undefined : params.status === "active" ? 1 : 0,
    search: search || undefined,
    ...paginationQuery(params),
  };
}
