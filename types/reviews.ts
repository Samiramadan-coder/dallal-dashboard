import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";

// Shapes of the admin Reviews module, as GET /api/v1/admin/reviews answers
// them (the example saved in Apidog)

export type Review = {
  id: number;
  deal_id: number;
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
};

export type ReviewsResponse = ApiResponse<{
  data: Review[];
  meta: PartialPagination;
}>;

// A row ready to render: the country code matched to the country list
export type ReviewRow = Review & { countryInfo: Country | null };
