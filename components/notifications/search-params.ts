import {
  createLoader,
  parseAsInteger,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import { paginationSearchParams } from "@/components/common/data-table/search-params";
import { BROADCAST_STATUSES, TEMPLATE_CATEGORIES } from "@/types/notifications";

// The notifications page's URL: ?view=templates&category=offers
// or ?status=scheduled&country=1&page=2

export const NOTIFICATION_VIEWS = ["messages", "templates"] as const;

export const notificationsSearchParams = {
  view: parseAsStringLiteral(NOTIFICATION_VIEWS).withDefault("messages"),
  status: parseAsStringLiteral(BROADCAST_STATUSES),
  // The country's id
  country: parseAsInteger,
  category: parseAsStringLiteral(TEMPLATE_CATEGORIES),
  ...paginationSearchParams,
};

export type NotificationsSearchParams = inferParserType<
  typeof notificationsSearchParams
>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

export const CLEAR_FILTERS = {
  status: null,
  country: null,
  category: null,
  page: null,
} as const;

export const loadNotificationsSearchParams = createLoader(
  notificationsSearchParams,
);

export function hasNotificationFilters(
  params: NotificationsSearchParams,
): boolean {
  return params.view === "templates"
    ? params.category !== null
    : params.status !== null || params.country !== null;
}

// URL state → GET /api/v1/admin/notifications/broadcasts query
export function broadcastsApiQuery(params: NotificationsSearchParams) {
  return {
    status: params.status ?? undefined,
    country_id: params.country ?? undefined,
    page: Math.max(1, params.page),
  };
}
