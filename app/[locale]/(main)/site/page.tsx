import { GlobeIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { requirePageAccess } from "@/lib/permissions";
import { getHomeBlocks, getSiteCountry } from "@/lib/site";
import EmptyState from "@/components/reusable/empty-state";
import CountrySelect from "@/components/settings/country-select";
import HomeBlocksEditor from "@/components/site/home-blocks";

export default async function Page({
  searchParams,
}: {
  // Country code, e.g. "AE"
  searchParams: Promise<{ country?: string }>;
}) {
  const [{ can }, { country: param }, t] = await Promise.all([
    requirePageAccess("marketing"),
    searchParams,
    getTranslations("Site"),
  ]);
  const { countries, country } = await getSiteCountry(param);

  if (!country) {
    return <EmptyState framed icon={GlobeIcon} title={t("noCountries")} />;
  }

  const homeBlocks = await getHomeBlocks(country.code);

  return (
    <div className="flex flex-col gap-4">
      <CountrySelect countries={countries} country={country.code} />
      <HomeBlocksEditor
        // A new country is a new list: no edits carried over
        key={country.code}
        data={homeBlocks}
        canEdit={can.edit}
      />
    </div>
  );
}
