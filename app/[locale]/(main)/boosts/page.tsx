import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { getBoosts, getBoostSummary, getStoreCredits } from "@/lib/boosts";
import { hasPermission, requirePageAccess } from "@/lib/permissions";
import { getPlans } from "@/lib/subscriptions";
import CreditsTable from "@/components/boosts/credits-table";
import DataPreview from "@/components/boosts/data-preview";
import { BoostsFilters } from "@/components/boosts/filters";
import {
  boostsApiQuery,
  creditsApiQuery,
  hasBoostFilters,
  loadBoostsSearchParams,
  summaryApiQuery,
} from "@/components/boosts/search-params";
import Summary from "@/components/boosts/summary";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, { admin }] = await Promise.all([
    loadBoostsSearchParams(searchParams),
    requirePageAccess("subscriptions"),
  ]);
  const canEdit = hasPermission(admin.permissions, "subscriptions.edit");
  const filtered = hasBoostFilters(params);

  if (params.view === "credits") {
    const [{ rows, pagination }, countries, plans] = await Promise.all([
      getStoreCredits(creditsApiQuery(params)),
      getAdminCountries(admin),
      getPlans(),
    ]);

    return (
      <CreditsTable
        rows={rows}
        meta={pagination}
        filtered={filtered}
        toolbar={<BoostsFilters countries={countries} />}
        planNames={Object.fromEntries(
          plans.map((plan) => [plan.key, plan.name]),
        )}
        canEdit={canEdit}
      />
    );
  }

  const [{ boosts, pagination }, summary, countries] = await Promise.all([
    getBoosts(boostsApiQuery(params)),
    getBoostSummary(summaryApiQuery(params)),
    getAdminCountries(admin),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <Summary summary={summary} />
      <DataPreview
        boosts={boosts}
        meta={pagination}
        filtered={filtered}
        toolbar={<BoostsFilters countries={countries} />}
        canEdit={canEdit}
      />
    </div>
  );
}
