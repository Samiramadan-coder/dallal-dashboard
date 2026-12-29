import { notFound } from "next/navigation";

import { getAllCountries } from "@/lib/admin";
import { getCountryWaitlist } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
import { MARKET_TIME_ZONES } from "@/constants/metal-prices";
import WaitlistView from "@/components/settings/countries/waitlist/waitlist-view";
import { summarizeWaitlist } from "@/components/settings/countries/waitlist/summarize";

export default async function Page({
  params,
}: PageProps<"/[locale]/settings/countries/[country]/waitlist">) {
  const { country: id } = await params;
  const countryId = Number(id);
  if (!Number.isInteger(countryId) || countryId <= 0) notFound();

  // 403 without countries.view (the settings layout only checks settings.view)
  await requirePageAccess("countries");

  const [countries, entries] = await Promise.all([
    getAllCountries(),
    getCountryWaitlist(countryId),
  ]);

  const country = countries.find((c) => c.id === countryId);
  if (!country) notFound();

  // Days are counted in the country's own time zone
  const summary = summarizeWaitlist(
    entries,
    MARKET_TIME_ZONES[country.code] ?? "UTC",
  );

  return <WaitlistView country={country} entries={entries} summary={summary} />;
}
