import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { getPayments } from "@/lib/subscriptions";
import { PaymentsFilters } from "@/components/subscriptions/filters";
import PaymentsTable from "@/components/subscriptions/payments-table";
import {
  hasPaymentFilters,
  loadPaymentsSearchParams,
  paymentsApiQuery,
} from "@/components/subscriptions/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required subscriptions.view; `can.edit` decides
  // whether Refund shows
  const [params, { admin, can }] = await Promise.all([
    loadPaymentsSearchParams(searchParams),
    requirePageAccess("subscriptions"),
  ]);

  const [{ payments, pagination }, countries] = await Promise.all([
    getPayments(paymentsApiQuery(params)),
    getAdminCountries(admin),
  ]);

  return (
    <PaymentsTable
      payments={payments}
      meta={pagination}
      tab={params.tab}
      filtered={hasPaymentFilters(params)}
      toolbar={<PaymentsFilters countries={countries} />}
      canEdit={can.edit}
    />
  );
}
