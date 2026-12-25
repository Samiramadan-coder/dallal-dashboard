import type { Money } from "@/types/subscriptions";

// GET /api/v1/admin/dashboard/overview, as Apidog documents it

// Review queues, oldest work first. Each one links to its list page
export const OVERVIEW_QUEUES = [
  "verifications",
  "store_applications",
  "listings",
  "branches",
  "sell_requests",
  "reports",
] as const;

export type OverviewQueue = (typeof OVERVIEW_QUEUES)[number];

export type DashboardOverview = {
  // ISO codes of the countries counted, e.g. ["AE", "SA"]
  countries: string[];
  active_listings: number;
  new_users: { today: number; last_7_days: number };
  // A queue the admin can't read may be left out
  queues: Partial<Record<OverviewQueue, number>>;
  open_sell_requests: number;
  // Trials that end within 3 days
  trials_ending: number;
  // One entry per currency. Only with revenue.view
  mrr?: Money[] | null;
  generated_at: string;
};

// The period a figure covers, as the API resolved ?range=
export type DashboardRange = {
  // "7d" | "30d" | "90d" | "12m"
  key: string;
  // Localized by the API, e.g. "آخر 30 يومًا"
  label: string;
  // Calendar days, e.g. "2026-11-14"
  from: string;
  to: string;
};

// GET /api/v1/admin/dashboard/analytics
export type DashboardAnalytics = {
  countries: string[];
  range: DashboardRange;
  // Sign-up steps in order: signed_up, phone_verified, verified, merchant
  funnel: { step: string; label: string; users: number }[];
  // Live listings. `category` is the catalog key, e.g. "gold_jewellery"
  listings_by_category: { category: string; listings: number }[];
  // ISO code
  listings_by_country: { country: string; listings: number }[];
  search_terms: {
    top: { term: string; searches: number }[];
    no_results: { term: string; searches: number }[];
  };
  sell_requests: {
    created: number;
    with_offers: number;
    offer_chosen: number;
    completed: number;
    // null when none were created. Apidog types it as a string
    // (a decimal, e.g. "12.5"); read it with Number()
    conversion_percent: number | string | null;
  };
  map: { impressions: number; pin_taps: number; directions_taps: number };
  generated_at: string;
};

// One plan and cycle's paid live subscriptions in a country
export type RevenuePlan = {
  // Plan key, e.g. "gold"
  plan: string;
  // "monthly" | "yearly"
  cycle: string;
  subscriptions: number;
  mrr: Money;
};

// Payments through one channel in the period (DH-153).
// gross = vat + store_fee + net
export type RevenueBySource = {
  // "web" | "apple" | "google"
  source: string;
  // Localized by the API, e.g. "App Store"
  source_label: string;
  payments: number;
  gross: Money;
  vat: Money;
  // The app store's cut; zero on the web
  store_fee: Money;
  net: Money;
};

// Revenue amounts are before VAT
export type RevenueByCountry = {
  // ISO code
  country: string;
  mrr: Money;
  arr: Money;
  plans: RevenuePlan[];
  subscriptions_revenue: Money;
  boosts_revenue: Money;
  boosts_sold: number;
  refunds: { count: number; amount: Money };
  vat_collected: Money;
  by_source?: RevenueBySource[];
};

export type RevenueTotals = {
  currency: string;
  mrr: Money;
  arr: Money;
  boosts_revenue: Money;
  refunds: Money;
  vat_collected: Money;
};

// GET /api/v1/admin/dashboard/revenue. revenue.view
export type DashboardRevenue = {
  countries: string[];
  range: DashboardRange;
  by_country: RevenueByCountry[];
  // One entry per currency
  totals: RevenueTotals[];
  // Paying stores whose subscription ended in the period
  churn: { ended: number; paying_at_start: number; percent: number | null };
  trial_conversion: {
    trials_ended: number;
    converted: number;
    percent: number | null;
  };
  generated_at: string;
};
