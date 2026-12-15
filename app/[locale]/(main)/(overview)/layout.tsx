import { getFormatter } from "next-intl/server";

import { getAdminCountries, getCurrentAdmin } from "@/lib/admin";
import { requirePage } from "@/lib/permissions";
import PageHeader from "@/components/reusable/page-header";
import InsightsFilters from "@/components/insights/filters";

// The header stays on screen while loading.tsx / error.tsx replace the cards
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [, format, admin] = await Promise.all([
    requirePage("overview"),
    getFormatter(),
    getCurrentAdmin(),
  ]);
  const countries = await getAdminCountries(admin);

  return (
    <>
      <PageHeader
        page="overview"
        subtitle={format.dateTime(new Date(), {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
        actions={<InsightsFilters countries={countries} />}
      />
      {children}
    </>
  );
}
