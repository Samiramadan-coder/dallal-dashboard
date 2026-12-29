import PageHeader from "@/components/reusable/page-header";
import { requirePageAccess } from "@/lib/permissions";

// The header stays on screen while loading.tsx / error.tsx replace the table
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 403 without conversations.view
  await requirePageAccess("conversations");

  return (
    <>
      <PageHeader page="conversations" />
      {children}
    </>
  );
}
