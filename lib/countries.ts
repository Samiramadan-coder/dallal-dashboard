import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import type { City, Country, WaitlistEntry } from "@/types/countries";
import type { ApiResponse, Pagination } from "@/types/shared";

// One page of countries for the countries table; `query` is its page and
// sort (see components/countries/search-params). Mutations in
// lib/actions/countries.ts and lib/actions/cities.ts refresh the tag
export async function getCountries(query: QueryParams) {
  const response = await api.get<
    ApiResponse<{ data: Country[]; meta: Pagination }>
  >("/api/v1/admin/countries", {
    query,
    next: { tags: ["countries"] },
  });

  return { countries: response.data.data, pagination: response.data.meta };
}

// Every city of a country for /countries/[country]/cities; the API doesn't
// paginate them. Mutations in lib/actions/cities.ts refresh the tag
export async function getCountryCities(countryId: number) {
  const response = await api.get<ApiResponse<City[]>>(
    `/api/v1/admin/countries/${countryId}/cities`,
    { next: { tags: ["cities"] } },
  );

  return response.data;
}

// One page of a country's waitlist for /settings/countries/[country]/waitlist
export async function getCountryWaitlist(
  countryId: number,
  query: QueryParams,
) {
  const response = await api.get<
    ApiResponse<{ data: WaitlistEntry[]; meta: Pagination }>
  >(`/api/v1/admin/countries/${countryId}/waitlist`, {
    query,
    next: { tags: ["waitlist"] },
  });

  return { entries: response.data.data, pagination: response.data.meta };
}
