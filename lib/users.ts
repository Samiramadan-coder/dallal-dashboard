import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import type { UserRow, UsersResponse } from "@/types/users";

// One page of users, with countries resolved. `query` comes from
// usersApiQuery (components/users/search-params)
export async function getUsers(query: QueryParams) {
  const [response, countries] = await Promise.all([
    api.get<UsersResponse>("/api/v1/admin/users", {
      query,
      next: { tags: ["users"] },
    }),
    getAllCountries(),
  ]);

  const byCode = new Map(
    countries.map((country) => [country.code.toUpperCase(), country]),
  );

  const users: UserRow[] = response.data.data.map((user) => ({
    ...user,
    countryInfo: user.primary_country
      ? (byCode.get(user.primary_country.toUpperCase()) ?? null)
      : null,
  }));

  return { users, pagination: response.data.meta };
}
