import { notFound } from "next/navigation";

import { getCountryIdTypes } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
import IdTypesTable from "@/components/settings/countries/id-types-table";

export default async function Page({
  params,
}: PageProps<"/[locale]/settings/countries/[country]/id-types">) {
  const { country } = await params;
  const countryId = Number(country);
  if (!Number.isInteger(countryId) || countryId <= 0) notFound();

  // Also checked by the layout; here it gives the action flags
  const [{ can }, idTypes] = await Promise.all([
    requirePageAccess("countries"),
    getCountryIdTypes(countryId),
  ]);

  return (
    <IdTypesTable idTypes={idTypes} countryId={countryId} canEdit={can.edit} />
  );
}
