import type { SearchParams } from "nuqs/server";
import { LockIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { getPriceLogs, toManualPriceLogs } from "@/lib/metal-prices";
import { getCurrentAdmin } from "@/lib/admin";
import { hasPermission } from "@/lib/permissions";
import EmptyState from "@/components/reusable/empty-state";
import { paginationQuery } from "@/components/common/data-table/search-params";
import { loadPriceLogSearchParams } from "@/components/metal-prices/history-logs/search-params";
import DataPreview from "@/components/metal-prices/history-logs/data-preview";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required metal_prices.view. The history is read from
  // the audit log, which needs its own permission. Cached since the layout
  // fetched the admin
  const [me, params] = await Promise.all([
    getCurrentAdmin(),
    loadPriceLogSearchParams(searchParams),
  ]);

  if (!hasPermission(me.permissions, "audit_logs.view")) {
    const t = await getTranslations("MetalPrices.historyLogs");
    return <EmptyState framed icon={LockIcon} title={t("noAccess")} />;
  }

  // Ending a manual price is a metal prices edit
  const canEnd = hasPermission(me.permissions, "metal_prices.edit");

  const { logs, pagination } = await getPriceLogs(
    params.view,
    paginationQuery(params),
  );

  return params.view === "overrides" ? (
    <DataPreview
      view="overrides"
      logs={toManualPriceLogs(logs)}
      meta={pagination}
      canEnd={canEnd}
    />
  ) : (
    <DataPreview
      view="reviews"
      logs={logs}
      meta={pagination}
      canEnd={canEnd}
    />
  );
}
