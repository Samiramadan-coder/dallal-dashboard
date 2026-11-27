import { requirePage } from "@/lib/permissions";
import PageHeader from "@/components/reusable/page-header";
import PageSwitcher from "@/components/settings/page-switcher";

// The header and tabs stay on screen while loading.tsx / error.tsx replace
// the page
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 403 without settings.view; the Countries pages also need countries.view
  await requirePage("settings");

  return (
    <>
      <PageHeader page="settings" />

      <div className="flex flex-col gap-4">
        <PageSwitcher />

        {children}
      </div>
    </>
  );
}
