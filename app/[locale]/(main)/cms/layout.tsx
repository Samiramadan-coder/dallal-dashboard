import { requirePage } from "@/lib/permissions";
import PageSwitcher from "@/components/cms/page-switcher";
import PageHeader from "@/components/reusable/page-header";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePage("cms");

  // The header and tabs stay on screen while loading.tsx / error.tsx replace
  // the page
  return (
    <div>
      <PageHeader page="cms" />

      <div className="flex flex-col gap-4">
        <PageSwitcher />

        {children}
      </div>
    </div>
  );
}
