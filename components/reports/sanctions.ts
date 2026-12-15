import type { Report } from "@/types/reports";
import { sanctionsFor, type Sanction } from "@/components/users/sanctions";

// What an admin can do to the reported account by hand, besides the ladder
// that confirming runs. Lifting stays on the Users page
export const REPORT_SANCTIONS = ["warn", "suspend", "ban"] as const;
export type ReportSanction = (typeof REPORT_SANCTIONS)[number];

// A suspension from a report starts at 30 days
export const REPORT_SUSPEND_DAYS = 30;

// The sanctions the account's status still takes
export function reportSanctionsFor(
  account: Report["target_user"],
): ReportSanction[] {
  if (!account) return [];
  const allowed: Sanction[] = sanctionsFor(account.status);
  return REPORT_SANCTIONS.filter((action) => allowed.includes(action));
}
