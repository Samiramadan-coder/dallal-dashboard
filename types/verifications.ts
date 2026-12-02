import type { Country } from "./countries";
import type { ApiResponse, Pagination } from "./shared";

// "pending" (waiting for the user's ID), "manual_review", "approved",
// "rejected", "revoked", "abandoned"; a string so a new one still renders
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
  // 0–1; null until the user finished the check
  scores: { liveness: number; face_match: number } | null;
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
};

export type VerificationsResponse = ApiResponse<{
  data: Verification[];
  meta: Pagination;
}>;

// A row ready to render: the country code matched to the country list
export type VerificationRow = Verification & {
  countryInfo: Country | null;
};
