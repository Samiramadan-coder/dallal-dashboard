import type { Country } from "./countries";
import type { ApiResponse, PartialPagination } from "./shared";

// Shapes of the admin Reports module, as GET /api/v1/admin/reports answers
// them (the examples saved in Apidog)

export const REPORT_STATUSES = [
  "open",
  "in_review",
  "confirmed",
  "dismissed",
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_TARGET_TYPES = ["listing", "user", "message"] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_REASONS = [
  "fake_stolen",
  "wrong_karat_weight",
  "prohibited_item",
  "scam_price",
  "already_sold",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_VIOLATIONS = [
  "stolen",
  "counterfeit",
  "plated_as_gold",
  "forged_karat_weight",
  "conflict_diamonds",
  "fake_watch",
  "other",
] as const;
export type ReportViolation = (typeof REPORT_VIOLATIONS)[number];

export type ReportTarget = {
  type: ReportTargetType;
  type_label: string;
  // null once a reported listing is gone
  id: number | null;
  // Accounts: the person's name, or the store's when one was reported
  name?: string | null;
  // Listings
  title?: string | null;
  removed?: boolean;
  // Messages
  chat_thread_id?: number;
  body?: string | null;
  sender_name?: string | null;
};

type Person = { id: number; name: string };

export type Report = {
  id: number;
  target: ReportTarget;
  // The account answerable for the target: the one the sanctions fall on
  target_user:
    | (Person & {
        status: string;
        status_label: string;
        confirmed_reports: number;
      })
    | null;
  store: { id: number; name?: string } | null;
  // ISO code ("AE")
  country: string | null;
  reporter: Person | null;
  reason: ReportReason;
  reason_label: string;
  text: string | null;
  // Signed links, valid one hour
  photos: string[];
  status: ReportStatus;
  status_label: string;
  assigned_to: Person | null;
  assigned_at: string | null;
  violation: ReportViolation | null;
  violation_label: string | null;
  sanction: string | null;
  sanction_label: string | null;
  listing_removed: boolean;
  resolution_note: string | null;
  resolved_by: Person | null;
  resolved_at: string | null;
  // ISO 8601
  created_at: string;
};

export type ReportsResponse = ApiResponse<{
  data: Report[];
  meta: PartialPagination;
}>;

// A row ready to render: the country code matched to the country list
export type ReportRow = Report & { countryInfo: Country | null };

// POST /api/v1/admin/reports/{id}/resolve
export type ReportResolution = {
  outcome: "confirmed" | "dismissed";
  // The sanctioned account reads it
  note: string;
  violation?: ReportViolation;
  remove_listing?: boolean;
};
