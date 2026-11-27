import type { SearchParams } from "nuqs/server";

import { getCountries } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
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
  const [{ can }, { countries, pagination }] = await Promise.all([
    requirePageAccess("countries"),
    getCountries(countriesApiQuery(params)),
  ]);

  return (
    <div className="flex flex-col gap-3">
      {can.create && (
        <div className="flex justify-end">
          <CreateEdit />
        </div>
      )}

      <DataPreview countries={countries} meta={pagination} can={can} />
    </div>
  );
}
