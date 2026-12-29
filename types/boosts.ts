import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";
import type { Money } from "./subscriptions";

// Shapes of the admin Boosts module (DH-102), as GET /api/v1/admin/boosts
// answers them: Bump, Featured and Pinned

export const BOOST_TYPES = ["bump", "featured", "pinned"] as const;
export type BoostType = (typeof BOOST_TYPES)[number];

export type Boost = {
  id: number;
  type: BoostType;
  type_label: string;
  listing: {
    id: number;
    title: string;
    status: string;
    cover_url: string | null;
  } | null;
  // null for a person's listing
  store: { id: number; name: string; slug: string } | null;
  user: { id: number; name: string; public_name: string | null } | null;
  // ISO code ("AE")
  country: string | null;
  pay_with: string;
  pay_with_label: string;
  credits_used: number;
  status: string;
  // Left out for a boost we show as ended before the API does (lib/boosts)
  status_label?: string;
  expiring: boolean;
  starts_at: string | null;
  // null for a Bump
  ends_at: string | null;
  created_at: string;
  // Before VAT and with it; null unless paid by card or in the app
  price: Money | null;
  total: Money | null;
  cancellable: boolean;
};

export type BoostsResponse = ApiResponse<{
  data: Boost[];
  meta: PartialPagination;
}>;

// A row ready to render: the country code matched to the country list
export type BoostRow = Boost & { countryInfo: Country | null };

type ByType = { type: BoostType; type_label: string };

// GET /api/v1/admin/boosts/summary: the last 30 days unless dated
export type BoostSummary = {
  from: string;
  to: string;
  // Running now
  active: { total: number; by_type: (ByType & { count: number })[] };
  // One entry per currency, before VAT
  revenue: {
    currency: string;
    total: Money;
    count: number;
    by_type: (ByType & { count: number; amount: Money })[];
  }[];
  credits: {
    used: number;
    free_featured_used: number;
    by_type: (ByType & { boosts: number; credits: number })[];
  };
  // Given by the team
  granted: number;
};

export type CreditKind = "boost" | "featured";

type CreditBalance = {
  monthly: number;
  added_by_admin: number;
  used: number;
  balance: number;
};

// GET /api/v1/admin/boosts/credits: one row per store with a plan
export type StoreCredits = {
  store: { id: number; name: string; slug: string };
  country: string | null;
  // The key only ("diamond_vip")
  plan: string;
  subscription_status: string;
  subscription_status_label: string;
  boost: CreditBalance;
  featured: CreditBalance;
};

export type StoreCreditsResponse = ApiResponse<{
  period: string;
  data: StoreCredits[];
  meta: PartialPagination;
}>;

export type StoreCreditsRow = StoreCredits & { countryInfo: Country | null };
