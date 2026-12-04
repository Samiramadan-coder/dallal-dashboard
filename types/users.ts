import type { Country } from "./countries";
import type { ApiResponse, Pagination } from "./shared";

// "pending", "active", "warned", "suspended", "banned"; a string so a new
// one still renders
export type UserStatus = string;

// One app user, as listed by GET /api/v1/admin/users
export type User = {
  id: number;
  name: string;
  // Shown to other users once verified ("Mariam Y.")
  public_name: string | null;
  email: string | null;
  // E.164
  phone: string | null;
  // "phone_verified", "individual_verified", "merchant_verified"
  level: string;
  // Translated by the API (Accept-Language)
  level_label: string;
  status: UserStatus;
  status_label: string;
  // The reason of the sanction in force, shown to the user
  status_reason: string | null;
  // ISO 8601; set while suspended
  suspended_until: string | null;
  // ISO codes ("SA", "AE")
  primary_country: string | null;
  browse_country: string | null;
  city: string | null;
  locale: string | null;
  // ISO 8601
  phone_verified_at: string | null;
  last_login_at: string | null;
  joined_at: string;
};

export type UsersResponse = ApiResponse<{
  data: User[];
  meta: Pagination;
}>;

// A row ready to render: the primary country matched to the country list
export type UserRow = User & {
  countryInfo: Country | null;
};

// A sanction or another admin action on the user, newest first
export type UserAuditEntry = {
  id: number;
  // "user.warned", "user.suspended", "user.banned", "user.sanction_lifted",
  // "user.viewed_as", …
  action: string;
  label: string;
  admin: { id: number; name: string } | null;
  reason: string | null;
  before: { status: UserStatus; suspended_until: string | null } | null;
  after: { status: UserStatus; suspended_until: string | null } | null;
  // ISO 8601
  at: string;
};

// GET /api/v1/admin/users/{id}: the drawer
export type UserDetail = {
  user: User;
  phones: {
    e164: string;
    is_primary: boolean;
    verified_at: string | null;
  }[];
  sanctions: UserAuditEntry[];
  audit: UserAuditEntry[];
};
