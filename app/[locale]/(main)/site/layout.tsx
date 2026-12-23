import { requirePage } from "@/lib/permissions";
import PageHeader from "@/components/reusable/page-header";
import PageSwitcher from "@/components/site/page-switcher";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // marketing.view
  await requirePage("site");

  // The header and tabs stay on screen while loading.tsx / error.tsx replace
  // the page
  return (
    <div>
      <PageHeader page="site" />

      <div className="flex flex-col gap-4">
        <PageSwitcher />

        {children}
      </div>
    </div>
  );
}
