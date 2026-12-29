import type { SearchParams } from "nuqs/server";
import { getTranslations } from "next-intl/server";

import { ForbiddenError } from "@/lib/api/errors";
import { getDashboardRevenue } from "@/lib/dashboard";
import { getPlans } from "@/lib/subscriptions";
import EmptyState from "@/components/reusable/empty-state";
import RevenueView from "@/components/revenue/revenue-view";
import {
  insightsApiQuery,
  loadInsightsSearchParams,
} from "@/components/insights/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required revenue.view
  const [params, t] = await Promise.all([
    loadInsightsSearchParams(searchParams),
    getTranslations("Insights.forbidden"),
  ]);

  const [revenue, plans] = await Promise.all([
    getDashboardRevenue(insightsApiQuery(params)),
    // Only names the plan keys, so a role that can't read plans gets the keys
    getPlans().catch((error: unknown) => {
      if (error instanceof ForbiddenError) return [];
      throw error;
    }),
  ]);

  // A country outside the admin's scope
  if (!revenue) {
    return (
      <EmptyState framed title={t("title")} description={t("description")} />
    );
  }

  return <RevenueView revenue={revenue} plans={plans} />;
}
