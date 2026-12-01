import { notFound } from "next/navigation";

import { getCityMeetingPlaces, getCountryCities } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
import MeetingPlacesTable from "@/components/settings/countries/meeting-places-table";

export default async function Page({
  params,
}: PageProps<"/[locale]/settings/countries/[country]/cities/[city]/meeting-places">) {
  const { country, city: cityParam } = await params;
  const countryId = Number(country);
  const cityId = Number(cityParam);
  if (!Number.isInteger(cityId) || cityId <= 0) notFound();

  // The layout already 404s for a city outside the country; the city's
  // location is where the meeting place map opens
  const [{ can }, cities, meetingPlaces] = await Promise.all([
    requirePageAccess("countries"),
    getCountryCities(countryId),
    getCityMeetingPlaces(cityId),
  ]);

  const city = cities.find((c) => c.id === cityId);
  if (!city) notFound();

  return (
    <MeetingPlacesTable
      meetingPlaces={meetingPlaces}
      city={city}
      // Meeting places belong to the country's cities, so changing them
      // needs countries.edit like the cities do
      canEdit={can.edit}
    />
  );
}
