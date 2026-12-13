import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
import type { StoreRow, StoresResponse } from "@/types/stores";

// One page of stores, with countries resolved. `query` comes from
// storesApiQuery (components/stores/search-params)
export async function getStores(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<StoresResponse>("/api/v1/admin/stores", {
      query,
      next: { tags: ["stores"] },
    }),
    getAllCountries(),
  ]);

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const stores: StoreRow[] = response.data.data.map((store) => ({
    ...store,
    countryInfo: store.country
      ? (byCode.get(store.country.toUpperCase()) ?? null)
      : null,
  }));

  const pagination = completePagination(
    response.data.meta,
    stores.length,
    query.per_page,
  );

  return { stores, pagination };
}
