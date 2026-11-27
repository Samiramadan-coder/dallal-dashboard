import type { SearchParams } from "nuqs/server";

import { getCountries } from "@/lib/countries";
import { getMetalSources } from "@/lib/metal-prices";
import { hasPermission, requirePageAccess } from "@/lib/permissions";
import type { PriceSourceOption } from "@/types/countries";
import CreateEdit from "@/components/settings/countries/create-edit";
import DataPreview from "@/components/settings/countries/data-preview";
import {
  countriesApiQuery,
  loadCountriesSearchParams,
} from "@/components/settings/countries/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await loadCountriesSearchParams(searchParams);

  // 403 without countries.view (the layout only checks settings.view)
  const [{ admin, can }, { countries, pagination }] = await Promise.all([
    requirePageAccess("countries"),
    getCountries(countriesApiQuery(params)),
  ]);

  // Names for the countries' gold_price_source_id. The sources endpoint
  // needs metal_prices.view; without it the column shows "Not set"
  const priceSources: PriceSourceOption[] = hasPermission(
    admin.permissions,
    "metal_prices.view",
  )
    ? (await getMetalSources()).sources.map((source) => ({
        id: source.id,
        name: source.reference_name || source.type_label,
        country: source.country.name,
      }))
    : [];

  return (
    <div className="flex flex-col gap-3">
      {can.create && (
        <div className="flex justify-end">
          <CreateEdit priceSources={priceSources} />
        </div>
      )}

      <DataPreview
        countries={countries}
        meta={pagination}
        can={can}
        priceSources={priceSources}
      />
    </div>
  );
}
