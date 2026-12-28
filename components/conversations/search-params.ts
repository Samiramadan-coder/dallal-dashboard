import {
  createLoader,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server";

import { paginationSearchParams } from "@/components/common/data-table/search-params";

// The conversations table's URL: ?view=flagged&q=ring&country=1&store=21
// &page=2, plus &thread=46 for the open chat (reports and sell requests link
// to it). Shared by the server page (loader) and the client filters

export const CONVERSATION_VIEWS = ["all", "flagged", "reported"] as const;

// The API takes up to 100 characters
export const SEARCH_MAX = 100;

export const conversationsSearchParams = {
  view: parseAsStringLiteral(CONVERSATION_VIEWS).withDefault("all"),
  // A name, the store or the listing's title
  q: parseAsString.withDefault(""),
  // The country's id
  country: parseAsInteger,
  // The chats of one store
  store: parseAsInteger,
  // The chat open in the drawer
  thread: parseAsInteger,
  ...paginationSearchParams,
};

export type ConversationsSearchParams = inferParserType<
  typeof conversationsSearchParams
>;

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// The filters alone (not the tab): "Clear filters"
export const CLEAR_FILTERS = {
  q: null,
  country: null,
  store: null,
  page: null,
} as const;

export const loadConversationsSearchParams = createLoader(
  conversationsSearchParams,
);

// Whether a filter narrows the tab, for the empty state
export function hasConversationFilters(
  params: ConversationsSearchParams,
): boolean {
  return params.q !== "" || params.country !== null || params.store !== null;
}

// URL state → GET /api/v1/admin/conversations query
export function conversationsApiQuery(params: ConversationsSearchParams) {
  return {
    flagged: params.view === "flagged" ? 1 : undefined,
    reported: params.view === "reported" ? 1 : undefined,
    q: params.q.slice(0, SEARCH_MAX) || undefined,
    country_id: params.country ?? undefined,
    store_id: params.store ?? undefined,
    page: Math.max(1, params.page),
  };
}
