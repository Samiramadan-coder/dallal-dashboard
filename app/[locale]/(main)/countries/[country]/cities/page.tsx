import { notFound } from "next/navigation";

import { getCountryCities } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
import CitiesTable from "@/components/countries/cities-table";

export default async function Page({
  params,
}: PageProps<"/[locale]/countries/[country]/cities">) {
  const { country } = await params;
  const countryId = Number(country);
  if (!Number.isInteger(countryId) || countryId <= 0) notFound();

  // Also checked by the layout; here it gives the action flags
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
