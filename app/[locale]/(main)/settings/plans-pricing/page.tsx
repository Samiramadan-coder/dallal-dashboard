import { TagIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { getAdminCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { getBoostPrices, getPlans } from "@/lib/subscriptions";
import EmptyState from "@/components/reusable/empty-state";
import PlansView from "@/components/settings/plans/plans-view";

export default async function Page() {
  // The settings layout required settings.view; plans belong to the
  // Subscriptions section, so they also need subscriptions.view.
  // `can.edit` unlocks prices; limits also need an admin of every country
  const [{ admin, can }, t] = await Promise.all([
    requirePageAccess("subscriptions"),
    getTranslations("Settings.plansPricing"),
  ]);

  const [plans, boostPrices, countries] = await Promise.all([
    getPlans(),
    getBoostPrices(),
    getAdminCountries(admin),
  ]);

  if (plans.length === 0) {
    return <EmptyState framed icon={TagIcon} title={t("empty")} />;
  }

  return (
    <PlansView
      plans={plans}
      boostPrices={boostPrices}
      countries={countries}
      canEdit={can.edit}
      canEditLimits={can.edit && admin.all_countries}
    />
  );
}
