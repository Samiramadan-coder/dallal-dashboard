import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";
import type { Money, PlanLimits } from "./subscriptions";

// Shapes of the admin Stores module, as the API answers them (no example is
// saved in Apidog yet)

// "active", "suspended", "unavailable", "closed"; a string so a new one
// still renders
export type StoreStatus = string;

// One row of GET /api/v1/admin/stores
export type Store = {
  id: number;
  // In the request's language
  name: string;
  slug: string;
  // ISO code ("AE")
  country: string;
  owner: { id: number; name: string } | null;
  status: StoreStatus;
  // Translated by the API: "Open", "مفتوح"
  status_label: string;
  // Plan key ("gold") and the subscription's status ("trialing")
  plan: string | null;
  plan_status: string | null;
  // Branches waiting for approval
  pending_branches: number;
  followers_count: number;
  // ISO 8601
  created_at: string;
};

// The list's meta may have current_page, last_page and total only;
// getStores fills in the rest
export type StoresResponse = ApiResponse<{
  data: Store[];
  meta: PartialPagination;
}>;

// A row ready to render: the country code matched to the country list
export type StoreRow = Store & { countryInfo: Country | null };

// "pending_review", "approved", "rejected"
export type BranchStatus = string;

export type StoreBranch = {
  id: number;
  // null when the store gave none: shown as "فرع {city}"
  name: string | null;
  is_main: boolean;
  city: { id: number; name: string } | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  // The storefront, checked before a new branch is approved
  exterior_photo_url: string | null;
  status: BranchStatus;
  // Translated by the API: "قيد المراجعة"
  status_label?: string;
  // Why it was rejected
  reason: string | null;
};

// The store's plan, as the store itself sees it
export type StoreSubscription = {
  plan: string;
  plan_name: string;
  cycle: string | null;
  status: string;
  status_label: string;
  // ISO 8601
  trial_ends_at: string | null;
  current_period_end: string | null;
  grace_ends_at: string | null;
  cancel_at_period_end: boolean;
  next_plan: string | null;
  next_cycle: string | null;
  credits: Record<string, number>;
  limits: PlanLimits;
  refundable_until: string | null;
};

// GET /api/v1/admin/stores/{id}: the public page plus the owner, the
// subscription and every branch whatever its status. Only what the drawer
// reads is typed
export type StoreDetail = {
  id: number;
  slug: string;
  // The public page on the website
  url: string | null;
  name: string;
  names: { ar: string | null; en: string | null };
  logo_url: string | null;
  verified: boolean;
  country: string;
  city: { id: number; name: string } | null;
  // Taking orders right now (the store can switch itself off)
  available: boolean;
  status: StoreStatus;
  status_label: string;
  founded_year: number | null;
  joined_at: string;
  description: string | null;
  trust: {
    response_rate: number | null;
    response_time_avg_minutes: number | null;
    sold_count: number;
    followers_count: number;
    offer_commitment_rate: number | null;
  };
  // The number is masked by the API
  licence: {
    number: string | null;
    authority: string | null;
    country: string | null;
  } | null;
  // YYYY-MM-DD
  licence_expires_at: string | null;
  reviews: { count: number; average: number | null };
  owner: { id: number; name: string; email: string | null } | null;
  // Set while suspended; shown to the store
  suspended_reason: string | null;
  subscription: StoreSubscription | null;
  // Approved branches only (what the public sees)
  branches: StoreBranch[];
  // Every branch, pending and rejected too
  all_branches: StoreBranch[];
  gold_prices?: {
    karat: string;
    label: string;
    total_per_gram: Money | null;
  }[];
};
