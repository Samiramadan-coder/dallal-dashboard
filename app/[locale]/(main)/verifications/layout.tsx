import PageHeader from "@/components/reusable/page-header";
import VerificationsPageSwitcher from "@/components/verifications/page-switcher";
import { requirePageAccess } from "@/lib/permissions";

// The header and the Individuals / Merchants switcher stay on screen while
// loading.tsx / error.tsx replace the table
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 403 without verifications.view, for both pages
  await requirePageAccess("verifications");

  return (
    <>
      <PageHeader page="verifications" />

      <div className="flex flex-col gap-4">
        <VerificationsPageSwitcher />
        {children}
      </div>
    </>
  );
}
