import type { SearchParams } from "nuqs/server";

import { getAllCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { getUsers } from "@/lib/users";
import DataPreview from "@/components/users/data-preview";
import { UsersFilters, UsersSearch } from "@/components/users/filters";
import {
  hasUserFilters,
  loadUsersSearchParams,
  usersApiQuery,
} from "@/components/users/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required users.view (enough for View as user);
  // `can.sanction` decides whether Warn / Suspend / Ban / Lift show,
  // `can.edit` whether Convert to merchant does
  const [params, { can }] = await Promise.all([
    loadUsersSearchParams(searchParams),
    requirePageAccess("users"),
  ]);

  // getAllCountries is cached per request: getUsers reuses it
  const [{ users, pagination }, countries] = await Promise.all([
    getUsers(usersApiQuery(params)),
    getAllCountries(),
  ]);

  return (
    <DataPreview
      users={users}
      meta={pagination}
      filtered={hasUserFilters(params)}
      search={<UsersSearch />}
      toolbar={<UsersFilters countries={countries} />}
      canSanction={can.sanction}
      canEdit={can.edit}
    />
  );
}
