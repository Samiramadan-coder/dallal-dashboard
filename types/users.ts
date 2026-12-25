import type { Country } from "./countries";
import type { ApiResponse, Pagination } from "./shared";
import type {
  ReviewRequest,
  Verification,
  VerificationStatus,
} from "./verifications";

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
  // Apidog types it as a string; every example is null, so an object with
  // a translated name is read too. Read it with cityName()
  city: string | { id: number; name: string } | null;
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

type UserAuditState = {
  status?: UserStatus;
  suspended_until?: string | null;
  merchant_required?: boolean;
};

// A sanction or another admin action on the user, newest first
export type UserAuditEntry = {
  id: number;
  // "user.warned", "user.suspended", "user.banned", "user.sanction_lifted",
  // "user.viewed_as", "user.converted_to_merchant", …
  action: string;
  label: string;
  admin: { id: number; name: string } | null;
  reason: string | null;
  // Sanctions carry the status; a conversion to merchant carries
  // merchant_required instead
  before: UserAuditState | null;
  after: UserAuditState | null;
  // ISO 8601
  at: string;
};

// The user's latest identity check, with any open request (DH-132). The
// drawer's "Verification" section; the full check is at /verifications?id=
export type UserVerification = Pick<
  Verification,
  "id" | "country" | "id_type" | "status" | "status_label" | "id_expires_at"
> &
  Partial<
    Pick<Verification, "purpose" | "decided_at" | "created_at" | "reason">
  > & {
    request?: ReviewRequest | null;
  };

// A move of the user's primary country, decided by a country_move
// verification (DH-136)
export type CountryMove = {
  verification_id: number;
  // ISO codes ("SA", "AE"); `from` is null for a first country
  from: string | null;
  to: string;
  status: VerificationStatus;
  status_label: string;
  // ISO 8601: asked, and decided (null while pending)
  at: string;
  decided_at: string | null;
};

// Why the user may have to open a store (DH-136, a "hidden merchant")
export type MerchantFlags = {
  sell_requests_30d: number;
  // Asked to open a store: new sell requests are refused until they apply
  merchant_required: boolean;
  merchant_required_at: string | null;
  has_open_store_application: boolean;
  // Stores the user owns; a count or the list, depending on the endpoint
  stores: number | unknown[];
};

// GET /api/v1/admin/users/{id}: the drawer. verification, country_moves and
// flags are optional until every environment serves them
export type UserDetail = {
  user: User;
  phones: {
    e164: string;
    is_primary: boolean;
    verified_at: string | null;
  }[];
  verification?: UserVerification | null;
  country_moves?: CountryMove[];
  flags?: MerchantFlags | null;
  sanctions: UserAuditEntry[];
  audit: UserAuditEntry[];
};

// The city's name, whichever shape the API sends it in
export function cityName(city: User["city"]): string | null {
  if (!city) return null;
  return typeof city === "string" ? city : city.name;
}

// POST /api/v1/admin/users/{id}/view-as: a read-only token for the user's
// account (30 minutes), for the website's view-as page
export type ViewAsSession = {
  token: string;
  // ISO 8601
  expires_at: string;
  // Always true: every write answers 403 read_only
  read_only: boolean;
};
