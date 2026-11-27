import PageHeader from "@/components/reusable/page-header";
import PageSwitcher from "@/components/countries/page-switcher";
import { requirePageAccess } from "@/lib/permissions";

// The header and switcher stay on screen while loading.tsx / error.tsx
// replace the page
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Guards every page in the section: 403 without countries.view
  await requirePageAccess("countries");

  return (
    <>
      <PageHeader page="countries" />

      <div className="flex flex-col gap-4">
        <PageSwitcher />

        {children}
      </div>
    </>
  );
}
