import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";

// Shapes of the admin Reviews module, as GET /api/v1/admin/reviews answers
// them (the example saved in Apidog)

export type Review = {
  id: number;
  // null: not from a deal, so the writer isn't a verified buyer
  deal_id: number | null;
  // "listing"
  kind: string;
  reviewer: { name: string } | null;
  reviewer_user_id: number | null;
  // The average of the axes
  rating: number;
  axes: { accuracy: number; response: number; fair_price: number } | null;
  text: string | null;
  reply: { text: string; at: string } | null;
  // ISO 8601
  created_at: string;
  // Who was reviewed: a store, or an individual seller
  store: { id: number; name: string } | null;
  seller_user_id: number | null;
  // ISO code ("AE")
  country: string | null;
  hidden: boolean;
  hidden_at: string | null;
  hidden_reason: string | null;
  // Not sent yet. "same_device" is the one only the backend can know
  flags?: string[];
};

export type ReviewsResponse = ApiResponse<{
  data: Review[];
  meta: PartialPagination;
}>;

// Signs of a fake or abusive review (lib/review-flags)
export const REVIEW_FLAGS = [
  "no_deal",
  "same_device",
  "burst",
  "profanity",
] as const;
export type ReviewFlag = (typeof REVIEW_FLAGS)[number];

// A row ready to render: the country code matched to the country list, and
// the flags worked out
export type ReviewRow = Review & {
  countryInfo: Country | null;
  signs: ReviewFlag[];
};

// One store's rating with and without its hidden reviews
export type StoreRating = {
  id: number;
  name: string;
  reviews: number;
  hidden: number;
  // The average of every review
  before: number;
  // Of the visible ones; null when all are hidden
  after: number | null;
};
