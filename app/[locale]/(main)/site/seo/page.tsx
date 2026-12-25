import { GlobeIcon } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { requirePageAccess } from "@/lib/permissions";
import { getSeoPages, getSiteCountry } from "@/lib/site";
import type { Locale } from "@/types/shared";
import EmptyState from "@/components/reusable/empty-state";
import CountrySelect from "@/components/settings/country-select";
import SeoPages from "@/components/site/seo/seo-pages";

// ?country=all: the values for every country, for all-country admins
const ALL = "all";

export default async function Page({
  searchParams,
}: {
  // Country code, e.g. "AE", or "all"
  searchParams: Promise<{ country?: string }>;
}) {
  const [{ can, admin }, { country: param }, t, locale] = await Promise.all([
    requirePageAccess("marketing"),
    searchParams,
    getTranslations("Site"),
    getLocale() as Promise<Locale>,
  ]);
  const { countries, country } = await getSiteCountry(param);
  // The API writes every-country values for all-country admins only
  // (403 country_scope otherwise); they start there
  const everyCountry =
    admin.all_countries && (param === ALL || !param || !country);

  if (!country && !everyCountry) {
    return <EmptyState framed icon={GlobeIcon} title={t("noCountries")} />;
  }

  const pages = await getSeoPages();
  const scope = everyCountry ? null : country!;

  return (
    <div className="flex flex-col gap-4">
      <CountrySelect
        countries={countries}
        country={scope?.code ?? ALL}
        all={
          admin.all_countries
            ? { value: ALL, label: t("seo.everyCountry") }
            : undefined
        }
      />
      <SeoPages
        key={scope?.code ?? ALL}
        pages={pages}
        country={scope?.code ?? null}
        countryName={scope?.name[locale] ?? t("seo.everyCountry")}
        canEdit={can.edit}
      />
    </div>
  );
}
