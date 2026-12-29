import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";
import type { Money } from "./subscriptions";

// Shapes of the admin Listings review module, as GET /api/v1/admin/listings
// answers them (the example saved in Apidog)

// "under_review", "active", "rejected", "reserved", "paused", "expired",
// "sold", "draft"; a string so a new one still renders
export type ListingStatus = string;

// A weight with its unit ("g")
export type ListingWeight = { unit: string; value: number };

// Why the listing was sent to review, e.g. { key: "new_store", label: "…" }.
// The label is translated by the API
export type ReviewReason = { key: string; label: string };

export type ListingMedia = {
  id: number;
  // "photo" or "video"
  kind: string;
  // Absolute: getListings resolves the API's /storage paths
  url: string;
  thumb_url: string | null;
};

// The store, or the individual, selling it
export type ListingSeller = {
  // "store" or "individual"
  type: string;
  id: number;
  name: string;
  // Stores only
  slug?: string | null;
  logo_url?: string | null;
};

// The listing's fields, as the seller filled them. Known keys are typed;
// a category may add others
export type ListingAttributes = {
  karat?: string;
  hallmark?: boolean;
  condition?: string;
  gross_weight?: ListingWeight;
  net_gold_weight?: ListingWeight;
  making_charge_type?: string;
  making_charge_value?: number;
  city_id?: number;
  title?: string;
  description?: string;
  [key: string]: unknown;
};

// Jewellery sends gold_value, making and stones; bullion sends metal_value
// and premium instead (seen on the live API; Apidog documents only the
// first). Only the parts present are shown
export type PriceBreakdown = {
  gold_value?: Money | null;
  making?: Money | null;
  stones?: Money | null;
  metal_value?: Money | null;
  premium?: Money | null;
  vat: Money | null;
  total: Money | null;
  // ISO 8601
  updated_at: string | null;
};

// One row of GET /api/v1/admin/listings
export type Listing = {
  id: number;
  title: string;
  description: string | null;
  // Category key ("gold_jewellery") and its name in the request's language
  category: string;
  category_name: string;
  // Type key inside the category ("ring")
  type: string | null;
  attributes: ListingAttributes;
  // "live" follows the gold price, "fixed" is set by the seller
  pricing_mode: string;
  price: Money | null;
  price_breakdown: PriceBreakdown | null;
  price_updated_at: string | null;
  badge: string | null;
  badge_label: string | null;
  fair_price: Money | null;
  karat: string | null;
  weight_g: number | null;
  // ISO code ("AE")
  country: string;
  city: { id: number; name: string } | null;
  status: ListingStatus;
  // Translated by the API: "Under review", "قيد المراجعة"
  status_label: string;
  quantity_available: number;
  media: ListingMedia[];
  seller: ListingSeller | null;
  counts: { views: number; saves: number; offers: number };
  // ISO 8601. When the seller published it, which is when review started
  published_at: string | null;
  // The category's badge on the listing, translated ("Accessory — not gold")
  category_badge?: string | null;
  // Categories that take a material certificate (prayer beads): "pending"
  // while it waits for a check; the label is translated
  material_status?: string | null;
  material_status_label?: string | null;
  has_material_certificate?: boolean;
  store_id: number | null;
  fixed_price: Money | null;
  min_price: Money | null;
  making: { type: string; value: number } | null;
  quantity: number;
  sold_quantity: number;
  // Why it is (or was) in the review queue
  review_reasons: ReviewReason[];
  // Shown to the seller
  reject_reason: string | null;
  // "admin" when a team member paused it: only an admin can resume it
  paused_reason: string | null;
  paused_reason_label: string | null;
  reserved_until: string | null;
  expires_at: string | null;
  // The account behind the listing
  user: { id: number; name: string } | null;
};

// getListings fills in the meta when the API leaves parts out
export type ListingsResponse = ApiResponse<{
  data: Listing[];
  meta: PartialPagination;
}>;

// One attribute as the seller filled it, labelled by the API in the
// request's language: "Karat" / "21 karat", "Hallmark" / "Yes". value_label
// is null when the value reads as is (a title, a number)
export type AttributeDetail = {
  key: string;
  label: string;
  value: unknown;
  value_label: string | null;
};

// GET /admin/listings/{id}, and what pause / resume / category / material
// answer with
export type ListingDetail = Listing & {
  attribute_details: AttributeDetail[];
  created_at: string | null;
  // Reports filed against this listing, in every status
  reports?: ListingReport[];
  // The seller's record, for the review
  seller_history?: SellerHistory | null;
};

export type ListingReport = {
  id: number;
  reason: string;
  // Translated by the API
  reason_label: string;
  status: string;
  status_label: string;
  // ISO 8601
  created_at: string;
};

export type SellerHistory = {
  user_id: number;
  status: string;
  status_label: string;
  confirmed_reports: number;
  // Newest first
  sanctions: {
    action: string;
    label: string;
    reason: string | null;
    // ISO 8601; set on a suspension
    until: string | null;
    at: string;
  }[];
  rejected_listings: number;
  removed_listings: number;
  account_created_at: string;
  account_age_days: number;
};

// GET /admin/listings?seller_type=
export const SELLER_TYPES = ["store", "individual"] as const;
export type SellerType = (typeof SELLER_TYPES)[number];

// A row ready to render: the country code matched to the country list
export type ListingRow = Listing & { countryInfo: Country | null };
