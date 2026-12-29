import { getAdminCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import PageHeader from "@/components/reusable/page-header";
import InsightsFilters from "@/components/insights/filters";

// The header stays on screen while loading.tsx / error.tsx replace the figures
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 403 without revenue.view
  const { admin } = await requirePageAccess("revenue");
  const countries = await getAdminCountries(admin);

  return (
    <>
      <PageHeader
        page="revenue"
        actions={<InsightsFilters countries={countries} range />}
      />
      {children}
    </>
  );
}
