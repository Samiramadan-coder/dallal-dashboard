import {
  createLoader,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";

// URL state shared by every server-mode table. Imported from "nuqs/server"
// so the server page (createLoader) and the client table (useQueryStates)
// parse the URL with the very same parsers

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50];
// Hand-edited ?per_page=100000 must not reach the API
const MAX_PAGE_SIZE = 100;

export const paginationSearchParams = {
  page: parseAsInteger.withDefault(1),
  per_page: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE),
};

export const loadPaginationSearchParams = createLoader(paginationSearchParams);

// Spread into every filter or tab change: the new rows start from page 1
export const RESET_PAGE = { page: null } as const;

export function paginationQuery(p: { page: number; per_page: number }) {
  return {
    page: Math.max(1, p.page),
    per_page: Math.min(MAX_PAGE_SIZE, Math.max(1, p.per_page)),
  };
}

// Sorting in server mode: ?sort=name&dir=desc. No admin list sorts on the
// server yet, so no table turns it on (columns opt in with enableSorting)
export const SORT_DIRECTIONS = ["asc", "desc"] as const;
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

export const sortSearchParams = {
  // The column's sort key (ColumnMeta.sortKey, else the column id)
  sort: parseAsString,
  dir: parseAsStringLiteral(SORT_DIRECTIONS).withDefault("asc"),
};

// Pagination + sorting: what DataTable itself reads and writes in server mode
export const tableSearchParams = {
  ...paginationSearchParams,
  ...sortSearchParams,
};
