import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { getStores } from "@/lib/stores";
import DataPreview from "@/components/stores/data-preview";
import { StoresFilters } from "@/components/stores/filters";
import {
  hasStoreFilters,
  loadStoresSearchParams,
  storesApiQuery,
} from "@/components/stores/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required stores.view; `can.suspend` decides whether
  // Suspend / Unsuspend show, `can.edit` whether branches can be decided
  const [params, { admin, can }] = await Promise.all([
    loadStoresSearchParams(searchParams),
    requirePageAccess("stores"),
  ]);

  const [{ stores, pagination }, countries] = await Promise.all([
    getStores(storesApiQuery(params)),
    getAdminCountries(admin),
  ]);

  return (
    <DataPreview
      stores={stores}
      meta={pagination}
      filtered={hasStoreFilters(params)}
      toolbar={<StoresFilters countries={countries} />}
      canSuspend={can.suspend}
      canEdit={can.edit}
    />
  );
}
