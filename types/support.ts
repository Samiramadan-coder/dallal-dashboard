import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";

// Shapes of the admin Support inbox, as GET /api/v1/admin/support/tickets
// answers them (the examples saved in Apidog, checked against real tickets)

export const SUPPORT_STATUSES = ["open", "answered", "closed"] as const;
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export const SUPPORT_CATEGORIES = [
  "account",
  "verification",
  "payments",
  "listing",
  "report_follow_up",
  // DH-150: a suspended or banned user contesting the sanction in force
  "appeal",
  "other",
] as const;
export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];

// The store's plan sets it: Diamond VIP → vip, Gold → high, the rest
// normal. An appeal is always "appeal" (DH-150)
export const SUPPORT_PRIORITIES = ["vip", "high", "appeal", "normal"] as const;
export type SupportPriority = (typeof SUPPORT_PRIORITIES)[number];

type Person = { id: number; name: string };

export type SupportTicket = {
  id: number;
  // "DH-000001"
  reference: string;
  category: SupportCategory;
  category_label: string;
  subject: string;
  status: SupportStatus;
  status_label: string;
  priority: SupportPriority;
  priority_label: string;
  store_id: number | null;
  // The listing, report or payment it is about
  related_id: string | null;
  // 24 hours from the last message of the user; null once answered or closed
  reply_due_at: string | null;
  last_message_at: string;
  closed_at: string | null;
  created_at: string;
  // Open and past reply_due_at
  overdue: boolean;
  user: { id: number; name: string; email: string } | null;
  store: { id: number; name: string } | null;
  // ISO code ("AE")
  country: string | null;
  assigned_to: Person | null;
  first_replied_at: string | null;
  // DH-150: on an appeal, the sanction being contested
  sanction?: TicketSanction | null;
};

export type TicketSanction = {
  // "suspended" | "banned"
  status: string;
  status_label: string;
  // ISO 8601; set on a suspension
  until: string | null;
  reason: string | null;
  decided_at: string | null;
  // The report that led to it, when there was one
  report_id: number | null;
  // false once it was lifted or ran out
  in_force: boolean;
};

export type SupportMessage = {
  id: number;
  from: "user" | "support";
  // The admin who wrote it; null for the user
  author: string | null;
  body: string;
  created_at: string;
  // A note for the team (POST …/notes): never shown to the user, never
  // notified. Missing on tickets from before DH-159
  internal?: boolean;
};

// GET /admin/support/tickets/{id}: the ticket with its thread, oldest first
export type SupportTicketDetail = SupportTicket & {
  messages: SupportMessage[];
};

export type SupportTicketsResponse = ApiResponse<{
  data: SupportTicket[];
  meta: PartialPagination;
}>;

// A row ready to render: the country code matched to the country list
export type SupportTicketRow = SupportTicket & { countryInfo: Country | null };
