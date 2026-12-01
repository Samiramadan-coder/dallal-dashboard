import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getCountryCities } from "@/lib/countries";
import { requirePageAccess } from "@/lib/permissions";
import type { Locale } from "@/types/shared";

// Heading of a city's meeting places, kept on screen while the table loads.
// 404 for a city that isn't in the country
export default async function Layout({
  children,
  params,
}: LayoutProps<"/[locale]/settings/countries/[country]/cities/[city]/meeting-places">) {
  // 403 without countries.view (the settings layout only checks settings.view)
  await requirePageAccess("countries");

  const { country, city: cityParam } = await params;
  const countryId = Number(country);
  if (!Number.isInteger(countryId) || countryId <= 0) notFound();

  const [locale, t, cities] = await Promise.all([
    getLocale() as Promise<Locale>,
    getTranslations("Countries.MeetingPlaces"),
    getCountryCities(countryId),
  ]);

  const city = cities.find((c) => String(c.id) === cityParam);
  if (!city) notFound();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Link
          href={`/settings/countries/${countryId}/cities`}
          className="inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5 rtl:rotate-180" />
          {t("back")}
        </Link>
        <h2 className="text-base font-bold text-foreground">
          {t("subtitle", { city: city.name[locale] })}
        </h2>
      </div>
      {children}
    </div>
  );
}
