import {
  createLoader,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import {
  paginationQuery,
  paginationSearchParams,
} from "@/components/common/data-table/search-params";

// The users table's URL: ?status=banned&q=fahad&level=phone_verified&
// country=SA&sort=name&page=2. Shared by the server page (loader) and the
// client filters (useQueryStates)

// GET /api/v1/admin/users?status=; "all" sends nothing
export const USER_STATUS_TABS = [
  "all",
  "active",
  "pending",
  "warned",
  "suspended",
  "banned",
] as const;
export type UserStatusTab = (typeof USER_STATUS_TABS)[number];

export const USER_LEVELS = [
  "phone_verified",
  "individual_verified",
  "merchant_verified",
] as const;

// The API's own sort names; "newest" is its default
export const USER_SORTS = ["newest", "oldest", "name"] as const;

export const usersSearchParams = {
  status: parseAsStringLiteral(USER_STATUS_TABS).withDefault("all"),
  q: parseAsString.withDefault(""),
  level: parseAsStringLiteral(USER_LEVELS),
  // Primary country code
  country: parseAsString,
  sort: parseAsStringLiteral(USER_SORTS).withDefault("newest"),
  ...paginationSearchParams,
};

export type UsersSearchParams = inferParserType<typeof usersSearchParams>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the status tab, page or sort): "Clear filters"
export const CLEAR_FILTERS = {
  q: null,
  level: null,
  country: null,
  page: null,
} as const;

export const loadUsersSearchParams = createLoader(usersSearchParams);

const COUNTRY = /^[A-Za-z]{2}$/;

// Whether anything narrows the list, for the empty state
export function hasUserFilters(params: UsersSearchParams): boolean {
  return (
    params.status !== "all" ||
    params.q.trim() !== "" ||
    params.level !== null ||
    params.country !== null
  );
}

// URL state → GET /api/v1/admin/users query. A hand-edited country that
// isn't a code is dropped instead of reaching the API
export function usersApiQuery(params: UsersSearchParams) {
  const q = params.q.trim();
  return {
    q: q || undefined,
    status: params.status === "all" ? undefined : params.status,
    level: params.level ?? undefined,
    country:
      params.country && COUNTRY.test(params.country)
        ? params.country.toUpperCase()
        : undefined,
    sort: params.sort,
    ...paginationQuery(params),
  };
}
