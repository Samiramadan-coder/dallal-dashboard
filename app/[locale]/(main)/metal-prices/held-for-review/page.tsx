import { requirePageAccess } from "@/lib/permissions";
import { getHeldPrices, getMetalSources } from "@/lib/metal-prices";
import DataPreview from "@/components/metal-prices/held-for-review/data-preview";

export default async function Page() {
  // The layout already required metal_prices.view; `can.edit` decides
  // whether Confirm / Reject show
  const [prices, sources, { can }] = await Promise.all([
    getHeldPrices(),
    getMetalSources(),
    requirePageAccess("metal_prices"),
  ]);

  return (
    <DataPreview
      prices={prices}
      guardPercent={sources.guard_percent}
      canReview={can.edit}
    />
  );
}
