import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";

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
  // ISO code, e.g. "AE"
  country?: string | null;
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
  // Translated by the API: "شهري"
  cycle_label?: string | null;
  status: SubscriptionStatus;
  status_label?: string;
  // ISO 8601
  trial_ends_at?: string | null;
  current_period_end?: string | null;
  grace_ends_at?: string | null;
  cancel_at_period_end?: boolean;
  // A change booked for the next renewal
  next_plan?: string | null;
  next_plan_name?: string | null;
  next_cycle?: string | null;
  // The price of the cycle, VAT included
  amount?: Money | null;
  // Until when the store may still be refunded (first payment + 7 days)
  refundable_until?: string | null;
  created_at?: string;
};

export type SubscriptionsResponse = ApiResponse<{
  data: Subscription[];
  meta: PartialPagination;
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
  // The backend's own link, which needs the admin's token; the table opens
  // /api/invoices/{id}/pdf instead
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
  cycle_label?: string | null;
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
  // DH-153: where the store paid. "web" | "apple" | "google"
  source?: string;
  source_label?: string;
  // What the store paid, the app store's cut (store_fee_rate %, zero on
  // the web) and what's left after it and the VAT
  gross?: Money | null;
  store_fee?: Money | null;
  store_fee_rate?: number | null;
  net?: Money | null;
  // A test purchase on App Store / Google Play
  is_sandbox?: boolean;
};

export type PaymentsResponse = ApiResponse<{
  data: Payment[];
  meta: PartialPagination;
}>;

// Rows ready to render: the store's country matched to the country list
export type SubscriptionRow = Subscription & { countryInfo: Country | null };
export type PaymentRow = Payment & { countryInfo: Country | null };

// When a plan change or a cancellation takes effect
export type ChangeWhen = "now" | "period_end";

// POST /api/v1/admin/subscriptions/{id}/change-plan
export type ChangePlanInput = {
  // A plan key
  plan: string;
  cycle: BillingCycle;
  when: ChangeWhen;
  reason: string;
};

// POST /api/v1/admin/subscriptions/{id}/cancel
export type CancelInput = { when: ChangeWhen; reason: string };

// ---- Boost prices: what a listing boost costs in each country

// Bump moves a listing up once; featured and pinned last duration_days
export const BOOST_KINDS = ["bump", "featured", "pinned"] as const;
export type BoostKind = (typeof BOOST_KINDS)[number];

// One row of GET /api/v1/admin/boost-prices. Typed from the endpoint's
// description (no example saved in Apidog yet): check against a real
// response
export type BoostPrice = {
  id?: number;
  country_id: number;
  // ISO code, e.g. "AE"
  country?: string;
  kind: BoostKind | (string & {});
  amount: Money;
  // null for a bump
  duration_days: number | null;
  is_active: boolean;
};

export type BoostPricesResponse = ApiResponse<BoostPrice[]>;

// PUT /api/v1/admin/boost-prices
export type BoostPriceInput = {
  country_id: number;
  kind: BoostKind;
  // Whole units of the country's currency
  amount: number;
  duration_days: number | null;
  is_active: boolean;
};
