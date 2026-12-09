import type { Country } from "./countries";
import type { ApiResponse, Pagination } from "./shared";

// Shapes of the admin Subscriptions module (DH-55 / DH-56 / DH-59).
// GET /admin/plans is documented with an example; /admin/subscriptions and
// /admin/payments are not yet, so their rows are typed from the store's own
// subscription and invoice endpoints, with every field that may be missing
// left optional

// A sum of money in a country's currency
export type Money = {
  amount: number;
  // ISO 4217, e.g. "AED"
  currency: string;
  // Localized by the API, e.g. "149 د.إ"
  formatted: string;
};

// "monthly" | "yearly"
export const BILLING_CYCLES = ["monthly", "yearly"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

// One price of a plan in one country
export type PlanPrice = {
  id: number;
  // ISO code, e.g. "AE"
  country: string;
  country_id: number;
  cycle: BillingCycle | (string & {});
  amount: Money;
};

// A plan's limits by key. null is unlimited. Some are on/off flags (1/0):
// see PLAN_LIMIT_FLAGS
export type PlanLimits = Record<string, number | null>;

// The limits that are switches rather than counts
export const PLAN_LIMIT_FLAGS = ["analytics_export", "listings_api"] as const;

// GET /api/v1/admin/plans: every plan, its limits and its prices in the
// admin's countries
export type Plan = {
  id: number;
  // "gold", "diamond_vip"
  key: string;
  name: { en: string; ar: string };
  trial_days: number;
  is_active: boolean;
  limits: PlanLimits;
  prices: PlanPrice[];
};

export type PlansResponse = ApiResponse<Plan[]>;

// PUT /api/v1/admin/plans/{id}/prices
export type PlanPriceInput = {
  country_id: number;
  cycle: BillingCycle;
  // Whole units of the country's currency
  amount: number;
};

// The store a subscription or payment belongs to
export type SubscriptionStore = {
  id: number;
  name: string;
  names?: { en?: string; ar?: string };
};

// "trialing", "active", "past_due", "grace", "paused", "cancelled"; a string
// so a new one still renders
export type SubscriptionStatus = string;

// One row of GET /api/v1/admin/subscriptions: a store's plan and status
export type Subscription = {
  id: number;
  store?: SubscriptionStore | null;
  // ISO code, e.g. "AE"
  country?: string | null;
  plan: string;
  plan_name?: string;
  cycle: BillingCycle | (string & {}) | null;
  status: SubscriptionStatus;
  status_label?: string;
  // ISO 8601
  trial_ends_at?: string | null;
  current_period_end?: string | null;
  grace_ends_at?: string | null;
  cancel_at_period_end?: boolean;
  // A change booked for the next renewal
  next_plan?: string | null;
  next_cycle?: string | null;
  amount?: Money | null;
  // Until when the store may still be refunded (first payment + 7 days)
  refundable_until?: string | null;
  created_at?: string;
};

export type SubscriptionsResponse = ApiResponse<{
  data: Subscription[];
  meta: Pagination;
}>;

// The VAT invoice issued for a payment
export type Invoice = {
  id: number;
  // A sequence per country, e.g. "AE-2026-000001"
  number: string;
  issued_at?: string;
  subtotal?: Money;
  vat_rate?: number;
  vat?: Money;
  total?: Money;
  pdf_url?: string | null;
};

// "paid", "failed", "refunded", "pending"; a string so a new one renders
export type PaymentStatus = string;

// One row of GET /api/v1/admin/payments
export type Payment = {
  id: number;
  store?: SubscriptionStore | null;
  country?: string | null;
  plan?: string | null;
  plan_name?: string | null;
  cycle?: string | null;
  status: PaymentStatus;
  status_label?: string;
  amount?: Money | null;
  // The store asked for its money back (the refund queue)
  refund_requested?: boolean;
  refund_requested_at?: string | null;
  refund_reason?: string | null;
  refundable_until?: string | null;
  refunded_at?: string | null;
  paid_at?: string | null;
  created_at?: string;
  invoice?: Invoice | null;
};

export type PaymentsResponse = ApiResponse<{
  data: Payment[];
  meta: Pagination;
}>;

// Rows ready to render: the store's country matched to the country list
export type SubscriptionRow = Subscription & { countryInfo: Country | null };
export type PaymentRow = Payment & { countryInfo: Country | null };
