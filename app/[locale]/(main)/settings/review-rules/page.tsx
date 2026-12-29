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
    getTranslations("Settings.reviewRules.sections"),
  ]);

  return (
    <SettingsGroupView
      country={country}
      group="review"
      layout={[
        {
          key: "newSellers",
          title: t("newSellers.title"),
          description: t("newSellers.description"),
          settings: [
            "review_new_store_first_listings",
            "review_individual_first_listing",
            "review_individual_first_sell_request",
          ],
        },
        {
          key: "riskyItems",
          title: t("riskyItems.title"),
          description: t("riskyItems.description"),
          settings: [
            "review_below_fair_price_percent",
            "review_antiques_always",
          ],
        },
      ]}
    />
  );
}
