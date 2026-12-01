import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import type {
  City,
  Country,
  IdType,
  MeetingPlace,
  WaitlistEntry,
} from "@/types/countries";
import type { ApiResponse, Pagination } from "@/types/shared";

// One page of countries for the countries table; `query` is its page and
// sort (see components/settings/countries/search-params). Mutations in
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

// Every meeting place of a city for
// /countries/[country]/cities/[city]/meeting-places; the API doesn't
// paginate them. Mutations in lib/actions/meeting-places.ts refresh the tag
export async function getCityMeetingPlaces(cityId: number) {
  const response = await api.get<ApiResponse<MeetingPlace[]>>(
    `/api/v1/admin/cities/${cityId}/meeting-places`,
    { next: { tags: ["meeting-places"] } },
  );

  return response.data;
}

// The API's per_page cap
const WAITLIST_PAGE_SIZE = 100;

// A country's whole waitlist, for its numbers and chart: the API has no
// stats endpoint, so every page is fetched (page 1, then the rest at once)
export async function getCountryWaitlist(countryId: number) {
  const path = `/api/v1/admin/countries/${countryId}/waitlist`;
  const fetchPage = (page: number) =>
    api.get<ApiResponse<{ data: WaitlistEntry[]; meta: Pagination }>>(path, {
      query: { page, per_page: WAITLIST_PAGE_SIZE },
      next: { tags: ["waitlist"] },
    });

  const first = await fetchPage(1);
  const rest = await Promise.all(
    Array.from({ length: first.data.meta.last_page - 1 }, (_, i) =>
      fetchPage(i + 2),
    ),
  );

  return [first, ...rest].flatMap((response) => response.data.data);
}

// The ID types of a country for /settings/countries/[country]/id-types.
// Mutations in lib/actions/countries.ts refresh the tag
export async function getCountryIdTypes(countryId: number) {
  const response = await api.get<
    ApiResponse<{ country: string; id_types: IdType[] }>
  >(`/api/v1/admin/countries/${countryId}/id-types`, {
    next: { tags: ["id-types"] },
  });

  return response.data.id_types;
}
