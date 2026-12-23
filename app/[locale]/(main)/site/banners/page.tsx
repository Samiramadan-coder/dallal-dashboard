import { GlobeIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { requirePageAccess } from "@/lib/permissions";
import { getBanners, getSiteCountry } from "@/lib/site";
import EmptyState from "@/components/reusable/empty-state";
import CountrySelect from "@/components/settings/country-select";
import Banners from "@/components/site/banners/banners";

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

  const banners = await getBanners(country.code);

  return (
    <div className="flex flex-col gap-4">
      <CountrySelect countries={countries} country={country.code} />
      <Banners
        key={country.code}
        country={country.code}
        banners={banners}
        canEdit={can.edit}
      />
    </div>
  );
}
