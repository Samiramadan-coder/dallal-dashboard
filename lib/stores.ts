import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import type { Pagination } from "@/types/shared";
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

  // The stores list answers only current_page, last_page and total: the
  // table needs the page size, and from / to follow from it
  const meta = response.data.meta;
  const perPage = meta.per_page ?? Number(query.per_page ?? 20);
  const from =
    meta.from ?? (stores.length ? (meta.current_page - 1) * perPage + 1 : 0);
  const pagination: Pagination = {
    ...meta,
    per_page: perPage,
    from,
    to: meta.to ?? (stores.length ? from + stores.length - 1 : 0),
  };

  return { stores, pagination };
}
