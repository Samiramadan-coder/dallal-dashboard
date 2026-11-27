import { notFound } from "next/navigation";
import type { SearchParams } from "nuqs/server";

import { getCountryWaitlist } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
import WaitlistTable from "@/components/settings/countries/waitlist-table";
import {
  loadPaginationSearchParams,
  paginationQuery,
} from "@/components/common/data-table/search-params";

export default async function Page({
  params,
  searchParams,
}: PageProps<"/[locale]/settings/countries/[country]/waitlist">) {
  const { country } = await params;
  const countryId = Number(country);
  if (!Number.isInteger(countryId) || countryId <= 0) notFound();

  const [, query] = await Promise.all([
    // 403 without countries.view (the settings layout only checks settings.view)
    requirePageAccess("countries"),
    loadPaginationSearchParams(searchParams as Promise<SearchParams>),
  ]);

  const { entries, pagination } = await getCountryWaitlist(
    countryId,
    paginationQuery(query),
  );

  return <WaitlistTable entries={entries} meta={pagination} />;
}
