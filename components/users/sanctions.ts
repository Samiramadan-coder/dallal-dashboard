import type { MerchantFlags, User } from "@/types/users";

export type Sanction = "warn" | "suspend" | "ban" | "lift";

// Everything an admin can do to a user from the table or the drawer. Each
// one asks for a reason, which the API writes to the audit log
export type UserAction = Sanction | "viewAs" | "convert";

// Suspensions the API takes, in days
export const SUSPEND_MIN_DAYS = 1;
export const SUSPEND_MAX_DAYS = 365;

// Warn and convert to merchant: the reason is shown or emailed to the
// user, 3–500 characters
export const USER_REASON_MIN = 3;

// Which sanctions a user in this status takes. Each step goes up from
// where the user is; anything sanctioned can be lifted back to active
export function sanctionsFor(status: string): Sanction[] {
  switch (status) {
    case "active":
    case "pending":
      return ["warn", "suspend", "ban"];
    case "warned":
      return ["suspend", "ban", "lift"];
    case "suspended":
      return ["ban", "lift"];
    case "banned":
      return ["lift"];
    default:
      return [];
  }
}

// Whether "Convert to merchant" applies: not a merchant yet, not asked
// already (the API answers 422 already_merchant / already_asked otherwise)
// and not already applying for a store.
// `flags` is undefined in the table, where the API doesn't send them
export function canConvert(
  user: Pick<User, "level" | "status">,
  flags?: MerchantFlags | null,
): boolean {
  if (user.level === "merchant_verified" || user.status === "banned") {
    return false;
  }
  if (!flags) return true;
  const ownsStore = Array.isArray(flags.stores)
    ? flags.stores.length > 0
    : flags.stores > 0;
  return (
    !flags.merchant_required && !flags.has_open_store_application && !ownsStore
  );
}
