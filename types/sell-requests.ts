import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";
import type { Money } from "./subscriptions";

// Shapes of the admin Sell requests module, as GET
// /api/v1/admin/sell-requests answers them (the example saved in Apidog)

// "under_review", "open", "offer_chosen", "completed", "rejected",
// "cancelled", "expired", "closed"; a string so a new one still renders
export type SellRequestStatus = string;

// One answer about the piece, labelled by the API: "Karat" / "21 karat"
export type SellRequestAttribute = {
  key: string;
  label: string;
  value: unknown;
  value_label: string | null;
};

// "frequent_seller" (more than 10 requests in 30 days), "new_piece": signs
// of a merchant posting as an individual. The saved example has none, so
// both a bare key and a labelled one are accepted
export type SellRequestFlag = string | { key: string; label?: string | null };

// A store as the request's lists name it
export type SellRequestStore = {
  id: number;
  name: string;
  slug: string;
  logo_url?: string | null;
};

// One store the request was sent to. VIP stores see it first: the others'
// visible_from comes later (the head start)
export type SellRequestRecipient = {
  store: SellRequestStore;
  visible_from: string | null;
  // Reached when the request widened beyond the first stores
  widened: boolean;
  // null until the 5-minute notifier runs for an open request
  notified_at: string | null;
};

// One store's offer: "active", "selected", "not_selected", "withdrawn"
export type SellRequestOffer = {
  id: number;
  store: SellRequestStore;
  amount: Money;
  note: string | null;
  status: string;
  status_label: string;
  sent_at: string;
  updated_at: string;
};

export type SellRequestAppointment = {
  at: string;
  // "seller" or "store"
  set_by: string;
  note: string | null;
  branch: {
    id: number;
    name: string | null;
    city: { id: number; name: string } | null;
    address: string | null;
  } | null;
};

// One thing that happened to the request (DH-184)
export type SellRequestEvent = {
  // "sent", "approved", "rejected", "opened", "widened", "extended",
  // "offer_chosen", "purchased", "completed", "expired", "cancelled",
  // "closed"
  event: string;
  // Translated by the API
  event_label: string;
  at: string | null;
  // "person", "store", "admin" or "system" (which may have no name)
  actor: { type: string; id?: number | null; name?: string | null } | null;
  reason: string | null;
};

// The deal the chosen offer opened
export type SellRequestDeal = {
  id: number;
  status: string;
  status_label: string;
  // The chosen offer's amount, then the price after inspection
  offer_amount: Money | null;
  final_amount: Money | null;
  price_change: {
    lowered: boolean;
    difference: Money | null;
    percent: number | null;
    reason: string | null;
    reason_label: string | null;
  } | null;
  appointment: SellRequestAppointment | null;
  store: SellRequestStore | null;
  chat_thread_id: number | null;
  cancel_reason?: string | null;
  price_set_at?: string | null;
  purchased_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  created_at?: string | null;
};

// One sell request; GET /sell-requests/{id}, approve, reject, extend and
// close answer with the same shape. The list leaves out the detail's
// recipients, offers, deal and history
export type SellRequest = {
  id: number;
  category: string;
  category_name: string;
  type: string | null;
  type_name: string | null;
  details: SellRequestAttribute[];
  // Absolute, signed URLs that expire
  photos: string[];
  note: string | null;
  expected_price: Money | null;
  estimate: Money | null;
  // ISO code ("AE")
  country: string;
  city: { id: number; name: string } | null;
  status: SellRequestStatus;
  // Translated by the API
  status_label: string;
  // ISO 8601. Set on approval: stores can offer until expires_at
  opened_at: string | null;
  expires_at: string | null;
  offers_count: number;
  created_at: string;
  user: { id: number; name: string; account_level: string } | null;
  flags: SellRequestFlag[];
  // Stores that see it now
  merchants_reached: number;
  widened_at: string | null;
  // Sent to the seller
  reject_reason: string | null;
  reviewed_at: string | null;
  // Closed by an admin (POST /sell-requests/{id}/close)
  close_reason?: string | null;
  closed_at?: string | null;
  // Detail only
  deal?: SellRequestDeal | null;
  recipients?: SellRequestRecipient[];
  offers?: SellRequestOffer[];
  // Oldest first
  history?: SellRequestEvent[];
};

export type SellRequestsResponse = ApiResponse<{
  data: SellRequest[];
  meta: PartialPagination;
}>;

// A row ready to render: the country code matched to the country list
export type SellRequestRow = SellRequest & { countryInfo: Country | null };

// GET /api/v1/admin/sell-requests/flagged-sellers: people whose requests
// look like a merchant's, to ask them to open a store
export type FlaggedSeller = {
  user: {
    id: number;
    name: string;
    public_name: string | null;
    account_level: string;
    account_level_label: string | null;
    // Already asked to open a store
    merchant_required: boolean;
  };
  flags: SellRequestFlag[];
  requests_30_days: number;
  last_request: {
    id: number;
    status: string;
    status_label: string;
    created_at: string;
  } | null;
};

export type FlaggedSellersResponse = ApiResponse<{
  data: FlaggedSeller[];
  meta: PartialPagination;
}>;
