import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";
import type { Money } from "./subscriptions";

// Shapes of the admin Sell requests module, as GET
// /api/v1/admin/sell-requests answers them (the example saved in Apidog)

// "under_review", "open", "rejected", "cancelled", "expired"; a string so a
// new one still renders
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

// One sell request; GET /sell-requests/{id}, approve and reject answer with
// the same shape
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
};

export type SellRequestsResponse = ApiResponse<{
  data: SellRequest[];
  meta: PartialPagination;
}>;

// A row ready to render: the country code matched to the country list
export type SellRequestRow = SellRequest & { countryInfo: Country | null };
