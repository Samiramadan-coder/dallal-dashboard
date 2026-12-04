import type { SearchParams } from "nuqs/server";

import { requirePageAccess } from "@/lib/permissions";
import { getStoreApplications } from "@/lib/store-applications";
import MerchantsDataPreview from "@/components/verifications/merchants/data-preview";
import {
  loadMerchantsSearchParams,
  merchantsApiQuery,
} from "@/components/verifications/merchants/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required verifications.view; `can.review` decides
  // whether the decisions show. Licences and photos need view_documents,
  // which the API enforces (documents_hidden)
  const [params, { can }] = await Promise.all([
    loadMerchantsSearchParams(searchParams),
    requirePageAccess("verifications"),
  ]);

  const { applications, pagination } = await getStoreApplications(
    merchantsApiQuery(params),
  );

  return (
    <MerchantsDataPreview
      applications={applications}
      meta={pagination}
      tab={params.tab}
      canReview={can.review}
    />
  );
}
