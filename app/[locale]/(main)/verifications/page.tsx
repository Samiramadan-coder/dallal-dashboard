import { requirePage } from "@/lib/permissions";
import PageHeader from "@/components/reusable/page-header";
import PagePlaceholder from "@/components/reusable/page-placeholder";
import { api } from "@/lib/api/client";

export default async function Page() {
  await requirePage("verifications");

  const verifications = await api.get("/api/v1/admin/verifications");

  console.log(verifications);

  return (
    <>
      <PageHeader page="verifications" />
      <PagePlaceholder href="/verifications" />
    </>
  );
}
