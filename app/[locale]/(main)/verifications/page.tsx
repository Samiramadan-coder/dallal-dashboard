import type { SearchParams } from "nuqs/server";

import { requirePageAccess } from "@/lib/permissions";
import {
  getLinkedVerification,
  getVerifications,
} from "@/lib/verifications";
import DataPreview from "@/components/verifications/data-preview";
import {
  loadVerificationsSearchParams,
  verificationsApiQuery,
} from "@/components/verifications/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required verifications.view; `can.review` decides
  // whether Approve / Reject / Revoke show
  const [params, { can }] = await Promise.all([
    loadVerificationsSearchParams(searchParams),
    requirePageAccess("verifications"),
  ]);

  const [{ verifications, pagination }, linked] = await Promise.all([
    getVerifications(verificationsApiQuery(params)),
    params.id ? getLinkedVerification(params.id) : null,
  ]);

  return (
    <DataPreview
      verifications={verifications}
      meta={pagination}
      tab={params.tab}
      canReview={can.review}
      linked={linked}
    />
  );
}
