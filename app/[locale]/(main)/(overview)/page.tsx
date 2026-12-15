import type { SearchParams } from "nuqs/server";
import { getTranslations } from "next-intl/server";

import { getCurrentAdmin } from "@/lib/admin";
import { getDashboardOverview } from "@/lib/dashboard";
import EmptyState from "@/components/reusable/empty-state";
import OverviewView from "@/components/overview/overview-view";
import {
  insightsApiQuery,
  loadInsightsSearchParams,
} from "@/components/insights/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, admin, t] = await Promise.all([
    loadInsightsSearchParams(searchParams),
    getCurrentAdmin(),
    getTranslations("Overview"),
  ]);

  // The overview counts what's open now, so it takes no period
  const overview = await getDashboardOverview(
    insightsApiQuery(params, { range: false }),
  );

  // A role that reads none of the queues, or a country outside the scope
  if (!overview) {
    return (
      <EmptyState
        framed
        title={t("forbidden.title")}
        description={t("forbidden.description")}
      />
    );
  }

  return <OverviewView overview={overview} permissions={admin.permissions} />;
}
