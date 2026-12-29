import PageHeader from "@/components/reusable/page-header";
import SubscriptionsPageSwitcher from "@/components/subscriptions/page-switcher";
import { requirePageAccess } from "@/lib/permissions";

// The header and the Subscriptions / Payments switcher stay on screen while
// loading.tsx / error.tsx replace the table
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 403 without subscriptions.view, for both pages
  await requirePageAccess("subscriptions");

  return (
    <>
      <PageHeader page="subscriptions" />

      <div className="flex flex-col gap-4">
        <SubscriptionsPageSwitcher />
        {children}
      </div>
    </>
  );
}
