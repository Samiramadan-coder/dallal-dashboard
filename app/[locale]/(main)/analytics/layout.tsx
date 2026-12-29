import { getAdminCountries, getCurrentAdmin } from "@/lib/admin";
import { requirePage } from "@/lib/permissions";
import PageHeader from "@/components/reusable/page-header";
import InsightsFilters from "@/components/insights/filters";

// The header stays on screen while loading.tsx / error.tsx replace the charts
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [, admin] = await Promise.all([
    requirePage("analytics"),
    getCurrentAdmin(),
  ]);
  const countries = await getAdminCountries(admin);

  return (
    <>
      <PageHeader
        page="analytics"
        actions={<InsightsFilters countries={countries} range />}
      />
      {children}
    </>
  );
}
