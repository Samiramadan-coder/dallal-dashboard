import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { countryLookup } from "@/lib/country-lookup";
import type {
  StoreApplicationRow,
  StoreApplicationsResponse,
} from "@/types/store-applications";

// One page of a merchant applications tab, with countries resolved. `query`
// comes from storeApplicationsApiQuery (components/verifications/merchants)
export async function getStoreApplications(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<StoreApplicationsResponse>("/api/v1/admin/store-applications", {
      query,
      next: { tags: ["store-applications"] },
    }),
    getAllCountries(),
  ]);

  const countryOf = countryLookup(countries);

  const applications: StoreApplicationRow[] = response.data.data.map(
    (item) => ({
      ...item,
      countryInfo: countryOf(item.country),
    }),
  );

  return { applications, pagination: response.data.meta };
}
