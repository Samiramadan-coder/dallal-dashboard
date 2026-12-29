import { getTranslations } from "next-intl/server";

import SettingsGroupView from "@/components/settings/settings-group-view";

export default async function Page({
  searchParams,
}: {
  // Country code, e.g. "AE"
  searchParams: Promise<{ country?: string }>;
}) {
  const [{ country }, t] = await Promise.all([
    searchParams,
    getTranslations("Settings.durationsLimits.sections"),
  ]);

  return (
    <SettingsGroupView
      country={country}
      group="durations"
      layout={[
        {
          key: "listings",
          title: t("listings.title"),
          description: t("listings.description"),
          settings: ["listing_reconfirm_days"],
        },
        {
          key: "offers",
          title: t("offers.title"),
          description: t("offers.description"),
          settings: [
            "offer_validity_hours",
            "counter_offers_per_side",
            "reservation_min_hours",
            "reservation_max_hours",
          ],
        },
        {
          key: "sellRequests",
          title: t("sellRequests.title"),
          description: t("sellRequests.description"),
          settings: [
            "sell_request_open_hours",
            "sell_request_widen_after_hours",
            "buyer_confirmation_days",
          ],
        },
      ]}
    />
  );
}
