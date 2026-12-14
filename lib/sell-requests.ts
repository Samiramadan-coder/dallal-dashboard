import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { getCountryCities } from "@/lib/countries";
import { ForbiddenError } from "@/lib/api/errors";
import { completePagination } from "@/lib/api/pagination";
import type {
  SellRequestRow,
  SellRequestsResponse,
} from "@/types/sell-requests";

// The city filter's options; without access to the country's cities, the
// filter hides
export async function getCityOptions(countryId: number) {
  try {
    return await getCountryCities(countryId);
  } catch (error) {
    if (error instanceof ForbiddenError) return [];
    throw error;
  }
}

// One page of sell requests, with countries resolved. `query` comes from
// sellRequestsApiQuery (components/sell-requests/search-params)
export async function getSellRequests(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<SellRequestsResponse>("/api/v1/admin/sell-requests", {
      query,
      next: { tags: ["sell-requests"] },
    }),
    getAllCountries(),
  ]);

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const sellRequests: SellRequestRow[] = response.data.data.map((item) => ({
    ...item,
    countryInfo: item.country
      ? (byCode.get(item.country.toUpperCase()) ?? null)
      : null,
  }));

  const pagination = completePagination(
    response.data.meta,
    sellRequests.length,
    query.per_page,
  );

  return { sellRequests, pagination };
}
