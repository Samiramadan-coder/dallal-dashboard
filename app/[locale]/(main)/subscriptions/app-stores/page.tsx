import { getAllCountries } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import {
  getIapPriceSyncs,
  getIapProducts,
  getPlans,
} from "@/lib/subscriptions";
import AppStores from "@/components/subscriptions/app-stores/app-stores";

export default async function Page() {
  // The layout already required subscriptions.view
  const [{ can, admin }, data, syncs, plans, countries] = await Promise.all([
    requirePageAccess("subscriptions"),
    getIapProducts(),
    getIapPriceSyncs(),
    getPlans(),
    getAllCountries(),
  ]);

  return (
    <AppStores
      data={data}
      syncs={syncs}
      plans={plans.map(({ key, name }) => ({ key, name }))}
      countries={countries}
      // Links are for admins of every country only (403 otherwise)
      canEdit={can.edit && admin.all_countries}
    />
  );
}
