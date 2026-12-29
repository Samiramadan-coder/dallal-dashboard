import "server-only";

import { api, type QueryParams } from "@/lib/api/client";
import { getAllCountries } from "@/lib/admin";
import { countryLookup } from "@/lib/country-lookup";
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

  const countryOf = countryLookup(countries);

  const users: UserRow[] = response.data.data.map((user) => ({
    ...user,
    countryInfo: countryOf(user.primary_country),
  }));

  return { users, pagination: response.data.meta };
}
