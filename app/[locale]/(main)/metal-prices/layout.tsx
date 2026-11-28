import { requirePage } from "@/lib/permissions";
import { getHeldCount, getMetalSources } from "@/lib/metal-prices";
import PageHeader from "@/components/reusable/page-header";
import PageSwitcher from "@/components/metal-prices/page-switcher";
import AutoRefresh from "@/components/metal-prices/auto-refresh";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePage("metalPrices");

  // Both are cached per request, so the pages reuse them
  const [{ refresh_minutes }, heldCount] = await Promise.all([
    getMetalSources(),
    getHeldCount(),
  ]);

  return (
    <div>
      <PageHeader page="metalPrices" />

      <div className="flex flex-col gap-4">
        <PageSwitcher heldCount={heldCount} />

        {children}
      </div>

      <AutoRefresh minutes={refresh_minutes} />
    </div>
  );
}
