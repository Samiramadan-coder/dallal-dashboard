import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";
import type { Money } from "./subscriptions";

// Shapes of the admin Deals module (DH-93), as GET /api/v1/admin/deals
// answers them: offers, reservations and deals in one list

export type DealType = "offer" | "deal";

// A person or a store on one side. In a sell request the person sells and
// the store buys
export type DealParty =
  | {
      type: "person";
      id: number;
      name: string;
      public_name: string | null;
      status: string;
      status_label: string;
    }
  | {
      type: "store";
      id: number;
      name: string;
      slug: string;
      logo_url: string | null;
      owner_user_id: number | null;
    };

export type DealActor = "buyer" | "seller" | "admin" | "system";

// How it ended; null while open or completed
export type DealEnd = {
  code: string;
  label: string;
  // Ended on its own
  auto: boolean;
  by: DealActor | null;
  by_label: string | null;
  note: string | null;
  at: string | null;
};

export type Deal = {
  type: DealType;
  type_label: string;
  // An offer's and a deal's ids are separate
  id: number;
  source: "store_listing" | "individual_listing" | "sell_request";
  source_label: string;
  status: string;
  status_label: string;
  auto_closed: boolean;
  end: DealEnd | null;
  // ISO code ("AE")
  country: string | null;
  city: string | null;
  listing: {
    id: number;
    title: string;
    status: string;
    status_label: string;
    cover_url: string | null;
  } | null;
  sell_request: {
    id: number;
    category: string;
    status: string;
    status_label: string;
  } | null;
  buyer: DealParty | null;
  seller: DealParty | null;
  quantity: number;
  offer_amount: Money | null;
  final_amount: Money | null;
  price_lowered: boolean;
  reserved_until: string | null;
  chat_thread_id: number | null;
  created_at: string;
  updated_at: string;
};

export type DealsResponse = ApiResponse<{
  data: Deal[];
  meta: PartialPagination;
}>;

// A row ready to render: the country code matched to the country list
export type DealRow = Deal & { countryInfo: Country | null };

export type DealEvent = {
  event: string;
  event_label: string;
  // Unknown for appointments set before 28 Dec 2026
  at: string | null;
  by: DealActor | null;
  by_label: string | null;
  amount: Money | null;
  note: string | null;
};

// GET /admin/deals/{id} and /admin/deals/offers/{id}: the same shape
export type DealDetail = Deal & {
  // Set on an offer once accepted
  deal_id: number | null;
  listing_offer_id: number | null;
  sell_request_offer_id: number | null;
  note: string | null;
  offer_expires_at: string | null;
  // Counter-offers each side has made
  counters: { buyer: number; seller: number } | null;
  price_reason: string | null;
  price_reason_label: string | null;
  appointment: {
    at: string;
    note: string | null;
    branch: { id: number; name: string } | null;
  } | null;
  confirm_by: string | null;
  timeline: DealEvent[];
};
