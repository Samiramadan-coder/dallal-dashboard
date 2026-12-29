import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { getCountryCities } from "@/lib/countries";
import { hasPermission, requirePageAccess } from "@/lib/permissions";
import { getStores } from "@/lib/stores";
import { getPlans } from "@/lib/subscriptions";
import DataPreview from "@/components/stores/data-preview";
import { StoresFilters, StoresSearch } from "@/components/stores/filters";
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
  // Suspend / Unsuspend show, `can.edit` whether branches can be decided and
  // a store marked unavailable
  const [params, { admin, can }] = await Promise.all([
    loadStoresSearchParams(searchParams),
    requirePageAccess("stores"),
  ]);

  const [{ stores, pagination }, countries, plans] = await Promise.all([
    getStores(storesApiQuery(params)),
    getAdminCountries(admin),
    getPlans(),
  ]);

  // Cities are offered for the chosen country, or the admin's only one
  const countryId =
    params.country ?? (countries.length === 1 ? countries[0].id : null);
  const cities = countryId !== null ? await getCountryCities(countryId) : [];

  // The list sends the plan's key only ("diamond_vip")
  const planNames = Object.fromEntries(
    plans.map((plan) => [plan.key, plan.name]),
  );

  return (
    <DataPreview
      stores={stores}
      meta={pagination}
      filtered={hasStoreFilters(params)}
      search={<StoresSearch />}
      toolbar={<StoresFilters countries={countries} cities={cities} />}
      planNames={planNames}
      canSuspend={can.suspend}
      canEdit={can.edit}
      canExtendTrial={hasPermission(admin.permissions, "subscriptions.edit")}
      canViewReports={hasPermission(admin.permissions, "reports.view")}
    />
  );
}
