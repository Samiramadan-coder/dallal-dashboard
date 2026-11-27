import type { SearchParams } from "nuqs/server";

import { getCountries } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
import CreateEdit from "@/components/countries/countries/create-edit";
import DataPreview from "@/components/countries/countries/data-preview";
import {
  countriesApiQuery,
  loadCountriesSearchParams,
} from "@/components/countries/countries/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await loadCountriesSearchParams(searchParams);

  // Also checked by the layout; here it gives the action flags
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
