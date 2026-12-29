import "server-only";

import { getAdminCountries, getCurrentAdmin } from "@/lib/admin";
import { ApiError, UnauthorizedError } from "@/lib/api/errors";
import { getMetalSources } from "@/lib/metal-prices";
import { getGuideRoles } from "@/lib/roles";
import { getPlatformRules, getSettings } from "@/lib/settings";
import { getBoostPrices, getPlans } from "@/lib/subscriptions";
import type { GuideFigure, GuideFigures, GuideLive } from "@/types/guide";
import type { Locale } from "@/types/shared";

type Printed = Record<Locale, string>;

const inBoth = (print: (locale: Locale) => string): Printed => ({
  en: print("en"),
  ar: print("ar"),
});

// "14 days", or "7–10 days" when countries or plans differ. undefined when
// there is nothing to state
function amount(
  values: (number | null)[],
  unit?: "day" | "hour" | "minute" | "percent",
): Printed | undefined {
  const known = values.filter(
    (value) => value !== null && value > 0,
  ) as number[];
  // Off somewhere: one figure would not be true everywhere
  if (known.length === 0 || known.length < values.length) return undefined;

  const min = Math.min(...known);
  const max = Math.max(...known);
  return inBoth((locale) => {
    const format = new Intl.NumberFormat(locale, {
      numberingSystem: "latn",
      ...(unit && { style: "unit", unit, unitDisplay: "long" }),
      ...(unit === "percent" && { unitDisplay: "short" }),
    });
    return min === max ? format.format(min) : format.formatRange(min, max);
  });
}

const names = (labels: Printed[]): Printed | undefined =>
  labels.length === 0
    ? undefined
    : inBoth((locale) =>
        labels
          .map((label) => label[locale])
          .join(locale === "ar" ? "، " : ", "),
      );

const activePlans = async () =>
  (await getPlans()).filter((plan) => plan.is_active);

async function newStoreListings() {
  const countries = await getAdminCountries(await getCurrentAdmin());
  const settings = await Promise.all(
    countries.map((country) => getSettings(country.code)),
  );
  return amount(
    settings.map(({ groups }) => {
      const setting = groups
        .flatMap((group) => group.settings)
        .find(({ key }) => key === "review_new_store_first_listings");
      return typeof setting?.value === "number" ? setting.value : null;
    }),
  );
}

const penaltyStep = async (sanction: string) =>
  (await getPlatformRules()).penalties.ladder.find(
    (step) => step.sanction === sanction,
  );

const FIGURES: Record<GuideFigure, () => Promise<Printed | undefined>> = {
  newStoreListings,
  trialDays: async () =>
    amount(
      (await activePlans())
        .map((plan) => plan.trial_days)
        // Not every plan comes with a trial
        .filter((days) => days > 0),
      "day",
    ),
  plans: async () => names((await activePlans()).map((plan) => plan.name)),
  featuredDays: async () =>
    amount(
      (await getBoostPrices())
        .filter((price) => price.kind === "featured" && price.is_active)
        .map((price) => price.duration_days),
      "day",
    ),
  refreshMinutes: async () => {
    const minutes = (await getMetalSources()).refresh_minutes;
    // "8 hours" rather than "480 minutes"
    return minutes % 60 === 0
      ? amount([minutes / 60], "hour")
      : amount([minutes], "minute");
  },
  guardPercent: async () =>
    amount([(await getMetalSources()).guard_percent], "percent"),
  warnReports: async () =>
    amount([(await penaltyStep("warning"))?.confirmed_reports ?? null]),
  suspendReports: async () =>
    amount([(await penaltyStep("suspension"))?.confirmed_reports ?? null]),
  suspendDays: async () =>
    amount([(await penaltyStep("suspension"))?.days ?? null], "day"),
  banViolations: async () =>
    names(
      // The API sends the labels in the request's language only, which is the
      // one on screen
      (await getPlatformRules()).penalties.ban_at_once.violations.map(
        ({ label }) => ({ en: label, ar: label }),
      ),
    ),
  roles: async () =>
    names(((await getGuideRoles()) ?? []).map((role) => role.label)),
};

// The roles and the named figures for the guides. A figure that fails to
// load (often a missing permission) is left out rather than failing the page
export async function getGuideLive(keys: GuideFigure[]): Promise<GuideLive> {
  const [roles, entries] = await Promise.all([
    getGuideRoles(),
    Promise.all(
      keys.map(async (key) => {
        try {
          return [key, await FIGURES[key]()] as const;
        } catch (error) {
          if (
            error instanceof ApiError &&
            !(error instanceof UnauthorizedError)
          )
            return [key, undefined] as const;
          throw error;
        }
      }),
    ),
  ]);

  return { roles, figures: Object.fromEntries(entries) as GuideFigures };
}
