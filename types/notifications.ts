// Shapes of the admin Notifications module (DH-106)

import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";

export const SEGMENTS = ["all", "level", "merchants", "waitlist"] as const;
export type Segment = (typeof SEGMENTS)[number];

export const LEVELS = [
  "phone_verified",
  "individual_verified",
  "merchant_verified",
] as const;
export type Level = (typeof LEVELS)[number];

export const CHANNELS = ["push", "in_app", "email"] as const;
export type Channel = (typeof CHANNELS)[number];

// The two that open one record need its id
export const LINK_SCREENS = [
  "listing",
  "store",
  "home",
  "search_alerts",
  "billing",
  "verification",
  "open_store",
] as const;
export type LinkScreen = (typeof LINK_SCREENS)[number];

export const needsLinkId = (screen: LinkScreen) =>
  screen === "listing" || screen === "store";

export type Bilingual = { ar: string; en: string };

export type AudiencePayload = {
  country_id: number;
  segment: Segment;
  // With segment "level"
  level?: Level;
  // A plan's key, with segment "merchants"
  plan?: string;
};

// GET /api/v1/admin/notifications/audience
export type Audience = {
  recipients: number;
  with_device: number;
  with_email: number;
};

// POST /api/v1/admin/notifications/broadcasts
export type BroadcastPayload = AudiencePayload & {
  title: Bilingual;
  body: Bilingual;
  // The waitlist has no accounts, so email only
  channels: Channel[];
  link?: { screen: LinkScreen; id?: number };
  // "YYYY-MM-DD HH:mm" on the country's clock; left out, it goes now
  scheduled_at?: string;
};

export const BROADCAST_STATUSES = [
  "scheduled",
  "sending",
  "sent",
  "cancelled",
] as const;

export type Broadcast = {
  id: number;
  status: (typeof BROADCAST_STATUSES)[number];
  status_label: string;
  // ISO code ("AE")
  country: string | null;
  country_id: number;
  segment: Segment;
  segment_label: string;
  level: Level | null;
  level_label: string | null;
  plan: string | null;
  title: Bilingual;
  body: Bilingual;
  channels: { key: Channel; label: string }[];
  link: { screen: string; id: number | null; url: string } | null;
  // UTC, and the same moment on the country's clock
  scheduled_at: string | null;
  scheduled_local: string | null;
  timezone: string | null;
  started_at: string | null;
  sent_at: string | null;
  created_by: { id: number; name: string } | null;
  created_at: string;
  // null until sending starts. recipients and processed, then one group of
  // counts per channel (null for a channel not chosen)
  stats: Record<string, unknown> | null;
};

export type BroadcastsResponse = ApiResponse<{
  data: Broadcast[];
  meta: PartialPagination;
}>;

export type BroadcastRow = Broadcast & { countryInfo: Country | null };

export const TEMPLATE_CATEGORIES = [
  "messages",
  "offers",
  "reviews",
  "verification",
  "listings",
  "billing",
  "saved",
  "sell_requests",
  "account",
] as const;

// The text of one automatic notification
export type NotificationTemplate = {
  // e.g. "offer.received"
  type: string;
  category: (typeof TEMPLATE_CATEGORIES)[number];
  category_label: string;
  screen: string;
  emailed: boolean;
  // Names the system fills in, written ":name" in the text
  placeholders: string[];
  body_editable: boolean;
  title: Bilingual;
  body: Bilingual | null;
  default: { title: Bilingual; body: Bilingual | null };
  is_changed: boolean;
  updated_at: string | null;
};
