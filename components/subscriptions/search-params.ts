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

// The Subscriptions and Payments tables' URLs. Shared by the server pages
// (loaders) and the client filters (useQueryStates)

// Spread into every filter change: new filters start from page 1
export const RESET_PAGE = { page: null } as const;

// ---- Subscriptions: ?q=majd&status=grace&plan=gold&country=1&page=2

// GET /api/v1/admin/subscriptions?status=; "all" sends nothing
export const SUBSCRIPTION_STATUS_TABS = [
  "all",
  "trialing",
  "active",
  "past_due",
  "grace",
  "paused",
  "cancelled",
] as const;
export type SubscriptionStatusTab = (typeof SUBSCRIPTION_STATUS_TABS)[number];

export const subscriptionsSearchParams = {
  // The store's name
  q: parseAsString.withDefault(""),
  status: parseAsStringLiteral(SUBSCRIPTION_STATUS_TABS).withDefault("all"),
  // A plan key, e.g. "gold"
  plan: parseAsString,
  // The country's id (the API filters by country_id)
  country: parseAsInteger,
  ...paginationSearchParams,
};

export type SubscriptionsSearchParams = inferParserType<
  typeof subscriptionsSearchParams
>;

export const loadSubscriptionsSearchParams = createLoader(
  subscriptionsSearchParams,
);

// The filters alone (not the status tab): "Clear filters"
export const CLEAR_SUBSCRIPTION_FILTERS = {
  q: null,
  plan: null,
  country: null,
  page: null,
} as const;

export function hasSubscriptionFilters(
  params: SubscriptionsSearchParams,
): boolean {
  return (
    params.q !== "" ||
    params.status !== "all" ||
    params.plan !== null ||
    params.country !== null
  );
}

// URL state → GET /api/v1/admin/subscriptions query
export function subscriptionsApiQuery(params: SubscriptionsSearchParams) {
  return {
    q: params.q.trim() || undefined,
    status: params.status === "all" ? undefined : params.status,
    plan: params.plan || undefined,
    country_id: params.country ?? undefined,
    ...paginationQuery(params),
  };
}

// ---- Payments: ?tab=refund_requests&status=paid&country=1&page=2

// "refund_requests" is the refund queue (refund_requested=1)
export const PAYMENT_TABS = ["all", "refund_requests"] as const;
export type PaymentTab = (typeof PAYMENT_TABS)[number];

// GET /api/v1/admin/payments?status=
export const PAYMENT_STATUSES = [
  "paid",
  "pending",
  "failed",
  "refunded",
] as const;

// GET /api/v1/admin/payments?source= (DH-153)
export const PAYMENT_SOURCES = ["web", "apple", "google"] as const;
export type PaymentSource = (typeof PAYMENT_SOURCES)[number];

export const paymentsSearchParams = {
  tab: parseAsStringLiteral(PAYMENT_TABS).withDefault("all"),
  status: parseAsStringLiteral(PAYMENT_STATUSES),
  source: parseAsStringLiteral(PAYMENT_SOURCES),
  // The country's id
  country: parseAsInteger,
  ...paginationSearchParams,
};

export type PaymentsSearchParams = inferParserType<typeof paymentsSearchParams>;

export const loadPaymentsSearchParams = createLoader(paymentsSearchParams);

// The filters alone (not the tab): "Clear filters"
export const CLEAR_PAYMENT_FILTERS = {
  status: null,
  source: null,
  country: null,
  page: null,
} as const;

// Not the tab: an empty refund queue is good news, not a filter to clear
export function hasPaymentFilters(params: PaymentsSearchParams): boolean {
  return (
    params.status !== null || params.source !== null || params.country !== null
  );
}

// URL state → GET /api/v1/admin/payments query
export function paymentsApiQuery(params: PaymentsSearchParams) {
  return {
    refund_requested: params.tab === "refund_requests" ? 1 : undefined,
    status: params.status ?? undefined,
    source: params.source ?? undefined,
    country_id: params.country ?? undefined,
    ...paginationQuery(params),
  };
}
