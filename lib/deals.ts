import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
import type { DealRow, DealsResponse } from "@/types/deals";

// The API pages by 25, whatever per_page asks for
export const DEALS_PAGE_SIZE = 25;

// One page of offers and deals, newest first, with countries resolved.
// `query` comes from dealsApiQuery (components/deals/search-params).
// deals.view
export async function getDeals(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<DealsResponse>("/api/v1/admin/deals", {
      query,
      next: { tags: ["deals"] },
    }),
    getAllCountries(),
  ]);

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const deals: DealRow[] = response.data.data.map((item) => ({
    ...item,
    countryInfo: item.country
      ? (byCode.get(item.country.toUpperCase()) ?? null)
      : null,
  }));

  const pagination = completePagination(
    response.data.meta,
    deals.length,
    DEALS_PAGE_SIZE,
  );

  return { deals, pagination };
}
