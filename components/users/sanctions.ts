export type Sanction = "warn" | "suspend" | "ban" | "lift";

// Suspensions the API takes, in days
export const SUSPEND_MIN_DAYS = 1;
export const SUSPEND_MAX_DAYS = 365;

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
