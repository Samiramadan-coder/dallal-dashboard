import type { NavigationKey } from "./dashboard-layout";
import type { RoleName } from "./roles";
import type { Locale } from "./shared";

// A role as the page guides show it: its name and the pages it can open
export type GuideRole = {
  name: RoleName;
  label: Record<Locale, string>;
  pages: NavigationKey[];
};

// What a guide text can name in braces ("{trialDays}"), read from the
// platform's own settings
export type GuideFigure =
  | "newStoreListings"
  | "trialDays"
  | "plans"
  | "featuredDays"
  | "refreshMinutes"
  | "guardPercent"
  | "roles"
  | "warnReports"
  | "suspendReports"
  | "suspendDays"
  | "banViolations";

// Each figure ready to print. One this admin can't read is missing
export type GuideFigures = Partial<Record<GuideFigure, Record<Locale, string>>>;

export type GuideLive = { roles: GuideRole[] | null; figures: GuideFigures };
