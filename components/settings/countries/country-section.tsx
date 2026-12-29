import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";

import { getAllCountries } from "@/lib/admin";
import type { Country } from "@/types/countries";
import type { Locale } from "@/types/shared";

// Heading of a country's sub-page (cities, waitlist) above its content.
// Used by their layouts, so it stays on screen while the content loads.
// 404 for an id that isn't a country
export default async function CountrySection({
  id,
  title,
  children,
}: {
  // The [country] route param
  id: string;
  // e.g. (country) => t("Cities.subtitle", { country })
  title: (countryName: string) => string;
  children: React.ReactNode;
}) {
  const [locale, countries] = await Promise.all([
    getLocale() as Promise<Locale>,
    getAllCountries(),
  ]);

  const country: Country | undefined = countries.find(
    (c) => String(c.id) === id,
  );
  if (!country) notFound();

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-base font-bold text-foreground">
        {title(country.name[locale])}
      </h2>
      {children}
    </div>
  );
}
