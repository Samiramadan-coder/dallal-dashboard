import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
import { countryLookup } from "@/lib/country-lookup";
import type {
  Boost,
  BoostsResponse,
  BoostSummary,
  StoreCreditsResponse,
} from "@/types/boosts";
import type { ApiResponse } from "@/types/shared";

// The API pages by 25, whatever per_page asks for
export const BOOSTS_PAGE_SIZE = 25;

// The API's expiry job can run late: past its end, a boost reads as ended here,
// as the summary already counts it
function withEnded(boost: Boost): Boost {
  const ended =
    boost.status === "active" &&
    boost.ends_at !== null &&
    new Date(boost.ends_at).getTime() <= Date.now();

  return ended
    ? {
        ...boost,
        status: "expired",
        status_label: undefined,
        cancellable: false,
      }
    : boost;
}

// One page of boosts, newest first. subscriptions.view
export async function getBoosts(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<BoostsResponse>("/api/v1/admin/boosts", {
      query,
      next: { tags: ["boosts"] },
    }),
    getAllCountries(),
  ]);

  const countryOf = countryLookup(countries);
  const boosts = response.data.data.map((item) => ({
    ...withEnded(item),
    countryInfo: countryOf(item.country),
  }));

  return {
    boosts,
    pagination: completePagination(
      response.data.meta,
      boosts.length,
      BOOSTS_PAGE_SIZE,
    ),
  };
}

export async function getBoostSummary(query: QueryParams) {
  const response = await api.get<ApiResponse<BoostSummary>>(
    "/api/v1/admin/boosts/summary",
    { query, next: { tags: ["boosts"] } },
  );
  return response.data;
}

// One page of the stores' Boost and free Featured balances this month
export async function getStoreCredits(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<StoreCreditsResponse>("/api/v1/admin/boosts/credits", {
      query,
      next: { tags: ["boosts"] },
    }),
    getAllCountries(),
  ]);

  const countryOf = countryLookup(countries);
  const rows = response.data.data.map((item) => ({
    ...item,
    countryInfo: countryOf(item.country),
  }));

  return {
    period: response.data.period,
    rows,
    pagination: completePagination(
      response.data.meta,
      rows.length,
      BOOSTS_PAGE_SIZE,
    ),
  };
}
