// Colour of a status pill (components/reusable/status-badge), so the same
// state looks the same in every module. Tones map to palette tokens only:
//   success → secondary (green), warning → primary (gold),
//   danger → destructive, neutral → muted
export type StatusTone = "success" | "warning" | "danger" | "neutral";

// Every status the API sends that the dashboard shows. Labels live in
// messages → Common.status; a status missing here renders neutral with its
// raw value humanized, so add new ones as modules land
export const STATUS_TONES = {
  // Admins, cities, countries (is_active)
  active: "success",
  inactive: "neutral",
  // Countries (status)
  live: "success",
  coming_soon: "warning",
  disabled: "neutral",
  // Metal prices
  published: "success",
  pending: "warning",
  rejected: "danger",
  superseded: "neutral",
  // Metal prices market summary
  open: "success",
  closed: "neutral",
  delayed: "warning",
  // Verifications (pending and rejected above)
  manual_review: "warning",
  approved: "success",
  revoked: "danger",
  abandoned: "neutral",
  // Sent back to the user for a document or a video call (DH-132)
  needs_info: "neutral",
  video_call_requested: "neutral",
  // Merchant applications (needs_info, approved, rejected above)
  submitted: "warning",
  under_review: "warning",
  // Users (active and pending above)
  warned: "warning",
  suspended: "danger",
  banned: "danger",
  // Subscriptions (active and pending above)
  trialing: "warning",
  past_due: "danger",
  grace: "warning",
  paused: "neutral",
  cancelled: "neutral",
  // Payments (pending above)
  paid: "success",
  failed: "danger",
  refunded: "neutral",
  refund_requested: "warning",
  // Stores (active, suspended, closed above). Switched off by the store
  // itself or by an admin
  unavailable: "neutral",
  // Branches (approved, rejected above)
  pending_review: "warning",
  // Listings (under_review, active, rejected, paused above)
  reserved: "warning",
  expired: "neutral",
  sold: "success",
  draft: "neutral",
  // Sell requests (open, under_review, rejected, expired, closed above)
  offer_chosen: "warning",
  completed: "success",
  // Offers on a sell request (active above)
  selected: "success",
  not_selected: "neutral",
  withdrawn: "neutral",
  // Offers and deals (pending, rejected, expired, withdrawn, reserved, sold,
  // completed, closed, cancelled above)
  held: "warning",
  appointment_pending: "warning",
  appointment_set: "warning",
  price_set: "warning",
  purchased: "success",
  // Boosts (active, expired, failed, cancelled above)
  pending_payment: "warning",
  done: "success",
  // Notification broadcasts (cancelled above)
  scheduled: "warning",
  sending: "warning",
  sent: "success",
  // Waitlist account type
  user: "neutral",
  merchant: "warning",
  // App store price sync (pending, failed above)
  synced: "success",
  no_price_point: "danger",
  not_configured: "neutral",
  not_mapped: "neutral",
} as const satisfies Record<string, StatusTone>;

export type KnownStatus = keyof typeof STATUS_TONES;
