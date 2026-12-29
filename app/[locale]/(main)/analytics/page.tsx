import type { SearchParams } from "nuqs/server";
import { getTranslations } from "next-intl/server";

import { getDashboardAnalytics } from "@/lib/dashboard";
import EmptyState from "@/components/reusable/empty-state";
import AnalyticsView from "@/components/analytics/analytics-view";
import {
  insightsApiQuery,
  loadInsightsSearchParams,
} from "@/components/insights/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, t] = await Promise.all([
    loadInsightsSearchParams(searchParams),
    getTranslations("Insights.forbidden"),
  ]);

  const analytics = await getDashboardAnalytics(insightsApiQuery(params));

  // The role can't read it, or the country is outside the admin's scope
  if (!analytics) {
    return (
      <EmptyState framed title={t("title")} description={t("description")} />
    );
  }

  return <AnalyticsView analytics={analytics} />;
}
