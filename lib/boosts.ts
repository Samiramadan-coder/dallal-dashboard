import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { completePagination } from "@/lib/api/pagination";
import type {
  BoostsResponse,
  BoostSummary,
  StoreCreditsResponse,
} from "@/types/boosts";
import type { ApiResponse } from "@/types/shared";

// The API pages by 25, whatever per_page asks for
export const BOOSTS_PAGE_SIZE = 25;

async function countriesByCode() {
  const countries = await getAllCountries();
  return new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );
}

// One page of boosts, newest first. subscriptions.view
export async function getBoosts(query: QueryParams) {
  const [response, byCode] = await Promise.all([
    api.get<BoostsResponse>("/api/v1/admin/boosts", {
      query,
      next: { tags: ["boosts"] },
    }),
    countriesByCode(),
  ]);

  const boosts = response.data.data.map((item) => ({
    ...item,
    countryInfo: byCode.get(item.country?.toUpperCase() ?? "") ?? null,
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
  const [response, byCode] = await Promise.all([
    api.get<StoreCreditsResponse>("/api/v1/admin/boosts/credits", {
      query,
      next: { tags: ["boosts"] },
    }),
    countriesByCode(),
  ]);

  const rows = response.data.data.map((item) => ({
    ...item,
    countryInfo: byCode.get(item.country?.toUpperCase() ?? "") ?? null,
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
