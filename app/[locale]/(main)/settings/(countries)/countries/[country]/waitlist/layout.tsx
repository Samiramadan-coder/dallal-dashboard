import { getTranslations } from "next-intl/server";

import { requirePageAccess } from "@/lib/permissions";
import CountrySection from "@/components/settings/countries/country-section";

export default async function Layout({
  children,
  params,
}: LayoutProps<"/[locale]/settings/countries/[country]/waitlist">) {
  // 403 without countries.view (the settings layout only checks settings.view)
  await requirePageAccess("countries");

  const [{ country }, t] = await Promise.all([
    params,
    getTranslations("Settings.Countries.Waitlist"),
  ]);

  return (
    <CountrySection
      id={country}
      title={(name) => t("heading", { country: name })}
    >
      {children}
    </CountrySection>
  );
}
