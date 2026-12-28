import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { getDeals } from "@/lib/deals";
import { hasPermission, requirePageAccess } from "@/lib/permissions";
import DataPreview from "@/components/deals/data-preview";
import { DealsFilters } from "@/components/deals/filters";
import {
  dealsApiQuery,
  hasDealFilters,
  loadDealsSearchParams,
} from "@/components/deals/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, { admin }] = await Promise.all([
    loadDealsSearchParams(searchParams),
    requirePageAccess("deals"),
  ]);

  const [{ deals, pagination }, countries] = await Promise.all([
    getDeals(dealsApiQuery(params)),
    getAdminCountries(admin),
  ]);

  return (
    <DataPreview
      deals={deals}
      meta={pagination}
      filtered={hasDealFilters(params)}
      toolbar={<DealsFilters countries={countries} />}
      canViewChat={hasPermission(admin.permissions, "conversations.view")}
    />
  );
}
