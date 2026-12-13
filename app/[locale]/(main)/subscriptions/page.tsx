import type { SearchParams } from "nuqs/server";

import { getAdminCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { getPlans, getSubscriptions } from "@/lib/subscriptions";
import { SubscriptionsFilters } from "@/components/subscriptions/filters";
import SubscriptionsTable from "@/components/subscriptions/subscriptions-table";
import {
  hasSubscriptionFilters,
  loadSubscriptionsSearchParams,
  subscriptionsApiQuery,
} from "@/components/subscriptions/search-params";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  // The layout already required subscriptions.view; `can.edit` decides
  // whether Extend trial / Change plan / Cancel show
  const [params, { admin, can }] = await Promise.all([
    loadSubscriptionsSearchParams(searchParams),
    requirePageAccess("subscriptions"),
  ]);

  // Plans and the admin's countries fill the filters
  const [{ subscriptions, pagination }, plans, countries] = await Promise.all([
    getSubscriptions(subscriptionsApiQuery(params)),
    getPlans(),
    getAdminCountries(admin),
  ]);

  return (
    <SubscriptionsTable
      subscriptions={subscriptions}
      meta={pagination}
      filtered={hasSubscriptionFilters(params)}
      toolbar={<SubscriptionsFilters plans={plans} countries={countries} />}
      plans={plans}
      canEdit={can.edit}
    />
  );
}
