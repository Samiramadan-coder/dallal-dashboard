import type { Country } from "./countries";
import type { ApiResponse, Pagination } from "./shared";
import type {
  ReviewFile,
  ReviewHistoryEntry,
  ReviewRequest,
} from "./verifications";

// "submitted", "under_review", "needs_info", "approved", "rejected"; a
// string so a new one still renders
export type StoreApplicationStatus = string;

// One merchant application, as listed by GET /api/v1/admin/store-applications
export type StoreApplication = {
  id: number;
  user: { id: number; name: string; account_level: string };
  // The store's name in the request's language, and both
  name: string;
  names: { ar: string | null; en: string | null };
  // The store's short description, as the applicant wrote it. Not in
  // Apidog; seen on the live API
  description?: string | null;
  // ISO code ("AE")
  country: string;
  city: { id: number; name: string } | null;
  status: StoreApplicationStatus;
  // Translated by the API (Accept-Language)
  status_label: string;
  // The open ask for another document or a video call
  request: ReviewRequest | null;
  // Set once rejected; shown to the applicant
  reason: string | null;
  // YYYY-MM-DD
  licence_expires_at: string | null;
  // Set once approved
  store_id: number | null;
  // ISO 8601
  decided_at: string | null;
  // The admin who started the review
  reviewed_by: { id: number; name: string } | null;
  // Only while new or under review
  waiting_hours: number | null;
  created_at: string;
  // The admin lacks verifications.view_documents: no numbers or files
  documents_hidden: boolean;
};

// GET /api/v1/admin/store-applications/{id}: the drawer
export type StoreApplicationDetail = StoreApplication & {
  licence_authority: string | null;
  licence_activities: string[];
  // null when documents_hidden
  licence_number: string | null;
  vat_registered: boolean;
  vat_number: string | null;
  // false: an authorisation letter from the owner is expected
  is_owner: boolean;
  lat: number | null;
  lng: number | null;
  address: string | null;
  categories: string[];
  // Licence, authorisation letter, storefront photo and anything uploaded
  // on request; empty when documents_hidden
  documents: ReviewFile[];
  history: ReviewHistoryEntry[];
};

export type StoreApplicationsResponse = ApiResponse<{
  data: StoreApplication[];
  meta: Pagination;
}>;

// A row ready to render: the country code matched to the country list
export type StoreApplicationRow = StoreApplication & {
  countryInfo: Country | null;
};
