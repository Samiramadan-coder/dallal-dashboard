import { getAdminCountries, getCurrentAdmin } from "@/lib/admin";
import { requirePageAccess } from "@/lib/permissions";
import { getCampaigns } from "@/lib/site";
import Campaigns from "@/components/site/campaigns/campaigns";

// Campaigns aren't kept per country: one list, each with its country or
// "every country"
export default async function Page() {
  const [{ can, admin }, { campaigns, total }, allCountries] =
    await Promise.all([
      requirePageAccess("marketing"),
      getCampaigns(),
      getCurrentAdmin().then(getAdminCountries),
    ]);

  return (
    <Campaigns
      campaigns={campaigns}
      total={total}
      countries={allCountries}
      // A campaign for every country is for all-country admins only
      canPickAll={admin.all_countries}
      canEdit={can.edit}
    />
  );
}
