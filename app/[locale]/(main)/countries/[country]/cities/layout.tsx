import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { getAllCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import type { Locale } from "@/types/shared";
import PageHeader from "@/components/reusable/page-header";

// The header stays on screen while loading.tsx / error.tsx replace the table
export default async function Layout({
  children,
  params,
}: LayoutProps<"/[locale]/countries/[country]/cities">) {
  // 403 without countries.view
  await requirePageAccess("countries");

  const [{ country: id }, locale, t, countries] = await Promise.all([
    params,
    getLocale() as Promise<Locale>,
    getTranslations("Countries.Cities"),
    getAllCountries(),
  ]);

  const country = countries.find((c) => String(c.id) === id);
  if (!country) notFound();

  return (
    <>
      <PageHeader
        page="countries"
        subtitle={t("subtitle", { country: country.name[locale] })}
      />
      {children}
    </>
  );
}
