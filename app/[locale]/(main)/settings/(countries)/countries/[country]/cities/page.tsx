import { notFound } from "next/navigation";

import { getCountryCities } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
import CitiesTable from "@/components/settings/countries/cities-table";

export default async function Page({
  params,
}: PageProps<"/[locale]/settings/countries/[country]/cities">) {
  const { country } = await params;
  const countryId = Number(country);
  if (!Number.isInteger(countryId) || countryId <= 0) notFound();

  // 403 without countries.view (the layout only checks settings.view)
  const [{ can }, cities] = await Promise.all([
    requirePageAccess("countries"),
    getCountryCities(countryId),
  ]);

  return (
    <CitiesTable
      cities={cities}
      countryId={countryId}
      // Cities belong to the country, so changing them needs countries.edit
      canEdit={can.edit}
    />
  );
}
