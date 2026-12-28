import type { Country } from "./countries";
import type { ReportReason, ReportStatus } from "./reports";
import type { ApiResponse, PartialPagination } from "./shared";
import type { Money } from "./subscriptions";

// Shapes of the admin Conversations module (DH-184), as
// GET /api/v1/admin/conversations answers them

type Side = {
  role: "buyer" | "seller";
  role_label: string;
  id: number;
  name: string;
};

// A store member who answered in the chat. The account a sanction falls on
export type ConversationMember = {
  user_id: number;
  // The name the chat shows
  name: string | null;
  status: string;
  status_label: string;
};

export type ConversationPerson = Side & {
  type: "person";
  // The name the chat shows
  public_name: string | null;
  status: string;
  status_label: string;
};

export type ConversationStore = Side & {
  type: "store";
  slug: string;
  logo_url: string | null;
  owner_user_id: number | null;
  // Detail only: who answered for the store
  members?: ConversationMember[];
};

export type ConversationParticipant = ConversationPerson | ConversationStore;

// What the chat is about
export type ConversationSubject = {
  type: "listing" | "sell_request";
  id: number;
  title: string;
  status: string;
  // Listings
  price?: Money | null;
  cover_url?: string | null;
};

type ConversationBase = {
  id: number;
  // ISO code ("AE")
  country: string | null;
  subject: ConversationSubject | null;
  participants: ConversationParticipant[];
  last_message_at: string | null;
  created_at: string;
  flagged_count: number;
};

export type Conversation = ConversationBase & {
  // The latest one
  deal: { id: number; status: string; status_label: string } | null;
  messages_count: number;
  reports_count: number;
};

export type ConversationsResponse = ApiResponse<{
  data: Conversation[];
  meta: PartialPagination;
}>;

// A row ready to render: the country code matched to the country list
export type ConversationRow = Conversation & { countryInfo: Country | null };

export type ConversationMessage = {
  id: number;
  type: "text" | "image" | "location" | "offer" | "system";
  sender: {
    type: "person" | "store" | "system";
    name: string | null;
    user_id: number | null;
  };
  // Localized for offers and system notices
  body: string | null;
  // Signed links, valid one hour
  photos: string[];
  location: { lat: number; lng: number; label: string | null } | null;
  // What the chat warned the receiver of: phone, link, scam_phrase
  flags: { key: string; label: string }[];
  created_at: string;
};

export type ConversationReport = {
  id: number;
  target_type: string;
  // Reports on one message
  chat_message_id: number | null;
  reason: ReportReason;
  reason_label: string;
  status: ReportStatus;
  status_label: string;
  created_at: string;
};

// GET /api/v1/admin/conversations/{id}: one page of messages, oldest first
export type ConversationDetail = ConversationBase & {
  deal: {
    id: number;
    status: string;
    status_label: string;
    offer_amount: Money | null;
    final_amount: Money | null;
    created_at: string;
  } | null;
  reports: ConversationReport[];
  messages: { data: ConversationMessage[]; meta: PartialPagination };
};
