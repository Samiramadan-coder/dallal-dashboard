import { Filter, Gem, MapPin, Search } from "lucide-react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { getAllCountries } from "@/lib/admin";
import { getCategoryNames } from "@/lib/categories";
import BarList from "@/components/insights/bar-list";
import PeriodNote from "@/components/insights/period-note";
import AnalyticsSection from "@/components/analytics/analytics-section";
import { Panel, StatTile } from "@/components/insights/stat-tile";
import type { DashboardAnalytics } from "@/types/dashboard";
import type { Locale } from "@/types/shared";

// Funnels and breakdowns for the chosen period and country
export default async function AnalyticsView({
  analytics,
}: {
  analytics: DashboardAnalytics;
}) {
  const [t, format, locale, countries, categories] = await Promise.all([
    getTranslations("Analytics"),
    getFormatter(),
    getLocale() as Promise<Locale>,
    getAllCountries(),
    // Labels the category keys; empty without catalog.view
    getCategoryNames(),
  ]);

  const number = (value: number) => format.number(value);
  // "—" when there's nothing to divide by
  const share = (part: number, whole: number) =>
    whole > 0
      ? format.number(part / whole, {
          style: "percent",
          maximumFractionDigits: 1,
        })
      : t("none");
  const countryName = (code: string) =>
    countries.find((c) => c.code.toUpperCase() === code.toUpperCase())?.name[
      locale
    ] ?? code;

  const { funnel, sell_requests: sell, map, search_terms: search } = analytics;
  const signedUp = funnel[0]?.users ?? 0;

  // Each step against the first, which is everyone in the funnel
  const funnelItems = funnel.map((step) => ({
    key: step.step,
    label: step.label,
    value: step.users,
    display: t("ofFirst", {
      count: number(step.users),
      share: share(step.users, signedUp),
    }),
  }));

  const sellItems = (
    ["created", "with_offers", "offer_chosen", "completed"] as const
  ).map((step) => ({
    key: step,
    label: t(`sellRequests.steps.${step}`),
    value: sell[step],
    display: t("ofFirst", {
      count: number(sell[step]),
      share: share(sell[step], sell.created),
    }),
  }));

  const terms = (list: { term: string; searches: number }[]) =>
    list.map((item) => ({
      key: item.term,
      label: item.term,
      value: item.searches,
      display: number(item.searches),
    }));

  return (
    <div className="flex flex-col gap-8">
      <AnalyticsSection
        icon={Filter}
        title={t("sections.conversion.title")}
        description={t("sections.conversion.description")}
      >
        <Panel title={t("funnel.title")} description={t("funnel.description")}>
          <BarList
            items={funnelItems}
            max={signedUp}
            empty={t("funnel.empty")}
          />
        </Panel>

        <Panel
          title={t("sellRequests.title")}
          description={
            sell.conversion_percent === null
              ? t("sellRequests.noConversion")
              : t("sellRequests.conversion", {
                  percent: format.number(
                    Number(sell.conversion_percent) / 100,
                    { style: "percent", maximumFractionDigits: 1 },
                  ),
                })
          }
        >
          <BarList
            items={sellItems}
            max={sell.created}
            empty={t("sellRequests.empty")}
          />
        </Panel>
      </AnalyticsSection>

      <AnalyticsSection
        icon={Gem}
        title={t("sections.listings.title")}
        description={t("sections.listings.description")}
      >
        <Panel title={t("byCategory.title")}>
          <BarList
            items={analytics.listings_by_category.map((row) => ({
              key: row.category,
              label: categories[row.category]?.[locale] ?? row.category,
              value: row.listings,
              display: number(row.listings),
            }))}
            empty={t("byCategory.empty")}
          />
        </Panel>

        <Panel title={t("byCountry.title")}>
          <BarList
            items={analytics.listings_by_country.map((row) => ({
              key: row.country,
              label: countryName(row.country),
              value: row.listings,
              display: number(row.listings),
            }))}
            empty={t("byCountry.empty")}
          />
        </Panel>
      </AnalyticsSection>

      <AnalyticsSection
        icon={Search}
        title={t("sections.search.title")}
        description={t("sections.search.description")}
      >
        <Panel title={t("search.top")}>
          <BarList items={terms(search.top)} empty={t("search.empty")} />
        </Panel>

        <Panel
          title={t("search.noResults")}
          description={t("search.noResultsDescription")}
        >
          <BarList
            items={terms(search.no_results)}
            empty={t("search.noResultsEmpty")}
          />
        </Panel>
      </AnalyticsSection>

      <AnalyticsSection
        icon={MapPin}
        title={t("map.title")}
        description={t("sections.map.description")}
        className="sm:grid-cols-3 lg:grid-cols-3"
      >
        <StatTile
          label={t("map.impressions")}
          value={number(map.impressions)}
          hint={t("map.impressionsHint")}
        />
        <StatTile
          label={t("map.pinTaps")}
          value={number(map.pin_taps)}
          hint={t("map.ofImpressions", {
            share: share(map.pin_taps, map.impressions),
          })}
        />
        <StatTile
          label={t("map.directionsTaps")}
          value={number(map.directions_taps)}
          hint={t("map.ofPinTaps", {
            share: share(map.directions_taps, map.pin_taps),
          })}
        />
      </AnalyticsSection>

      <PeriodNote
        range={analytics.range}
        generatedAt={analytics.generated_at}
      />
    </div>
  );
}
