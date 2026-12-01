import { getMetalSources, getSourceRows, marginGrades } from "@/lib/metal-prices";
import { requirePageAccess } from "@/lib/permissions";
import FeedSettings from "@/components/metal-prices/margin-hours/feed-settings";
import DataPreview from "@/components/metal-prices/margin-hours/data-preview";

export default async function Page() {
  // The layout already required metal_prices.view; `can.edit` decides
  // whether rows can be edited. Sources are cached per request, so the
  // layout's fetch is reused
  const [{ market_open, refresh_minutes, guard_percent }, sources, { can }] =
    await Promise.all([
      getMetalSources(),
      getSourceRows(),
      requirePageAccess("metal_prices"),
    ]);

  return (
    <div className="flex flex-col gap-5">
      <FeedSettings
        marketOpen={market_open}
        refreshMinutes={refresh_minutes}
        guardPercent={guard_percent}
      />

      <DataPreview
        sources={sources}
        grades={marginGrades(sources)}
        canEdit={can.edit}
      />
    </div>
  );
}
