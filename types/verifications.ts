import type { Country } from "./countries";
import type { ApiResponse, Pagination } from "./shared";

// "pending" (waiting for the user's ID), "manual_review", "needs_info",
// "video_call_requested", "approved", "rejected", "revoked", "abandoned";
// a string so a new one still renders
export type VerificationStatus = string;

// One identity check, as listed by GET /api/v1/admin/verifications
export type Verification = {
  id: number;
  user: {
    id: number;
    name: string;
    // Shown to other users once verified ("Mariam Y.")
    public_name: string | null;
    // "phone_verified", "individual_verified", …
    account_level: string;
  };
  // ISO code ("AE", "SA")
  country: string;
  // "emirates_id", "national_id", "iqama", …
  id_type: string;
  // "verify" (first time) or "country_move"
  purpose: string;
  provider: string;
  status: VerificationStatus;
  // Translated by the API (Accept-Language)
  status_label: string;
  // Why the provider didn't auto-approve: "face_mismatch",
  // "liveness_failed", "document_unreadable", "duplicate_id", …
  flags: string[];
  // Set once rejected or revoked: "admin", "id_expired", "revoked", …
  reason_code: string | null;
  reason: string | null;
  // YYYY-MM-DD
  id_expires_at: string | null;
  // 0–1; null until the user finished the check. A provider may send only
  // some of them (face_match without liveness)
  scores: { liveness?: number | null; face_match?: number | null } | null;
  // ISO 8601
  decided_at: string | null;
  // null for automatic decisions
  decided_by: { id: number; name: string } | null;
  created_at: string;
  // Only while in the review queue
  waiting_hours: number | null;
  // The admin lacks verifications.view_documents: `documents` is null
  documents_hidden: boolean;
};

// The open ask for another document or a video call (DH-132). Shared by
// identity verifications and merchant applications
export type ReviewRequest = {
  type: "document" | "video_call" | (string & {});
  // Translated by the API
  type_label: string;
  // Set for a document request
  document_type: string | null;
  document_label: string | null;
  // Shown to the user
  note: string;
  // ISO 8601, for a video call; null for a document request
  proposed_times: string[] | null;
  requested_at: string;
  // Set once the user uploaded the file or answered; the request stays
  // open until an admin decides
  answered_at?: string | null;
};

// A file the user uploaded. `url` is the API's, which needs the admin's
// token: open it through the dashboard's file route by `index` instead
export type ReviewFile = {
  index: number;
  type: string;
  type_label: string;
  // The original file name; identity verifications don't send one
  name?: string | null;
  mime: string;
  uploaded_at: string;
  url: string;
};

// One step of a review, oldest first
export type ReviewHistoryEntry = {
  // "kyc.document_requested", "store_application.review_started", …
  action: string;
  // Translated by the API
  label: string;
  by: { type: "user" | "admin" | (string & {}); id: number; name: string } | null;
  reason: string | null;
  details: Record<string, unknown> | null;
  at: string;
};

// GET /api/v1/admin/verifications/{id}: the list row plus the ID's data
export type VerificationDetail = Verification & {
  id_number: string | null;
  first_name: string | null;
  last_name: string | null;
  // YYYY-MM-DD
  date_of_birth: string | null;
  // Image URLs; null when hidden or not uploaded yet
  documents: {
    front: string | null;
    back: string | null;
    selfie: string | null;
  } | null;
  // DH-132. Optional until every environment serves them
  request?: ReviewRequest | null;
  // Files uploaded on request; null without verifications.view_documents
  extra_documents?: ReviewFile[] | null;
  history?: ReviewHistoryEntry[];
};

export type VerificationsResponse = ApiResponse<{
  data: Verification[];
  meta: Pagination;
}>;

// A row ready to render: the country code matched to the country list
export type VerificationRow = Verification & {
  countryInfo: Country | null;
};
