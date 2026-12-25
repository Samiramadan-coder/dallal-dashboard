import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { getAllCountries } from "@/lib/admin";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import CsvDownloadButton, {
  type CsvCell,
} from "@/components/common/csv-download-button";
import PeriodNote from "@/components/insights/period-note";
import { Panel, StatGroup, StatTile } from "@/components/insights/stat-tile";
import type { DashboardRevenue } from "@/types/dashboard";
import {
  BILLING_CYCLES,
  type BillingCycle,
  type Money,
  type Plan,
} from "@/types/subscriptions";
import type { Locale } from "@/types/shared";

// Money for the period and the recurring revenue behind it, per country
// and currency. Amounts are before VAT
export default async function RevenueView({
  revenue,
  plans,
}: {
  revenue: DashboardRevenue;
  // Names the plan keys; empty when the admin can't read the plans
  plans: Pick<Plan, "key" | "name">[];
}) {
  const [t, tCycles, format, locale, countries] = await Promise.all([
    getTranslations("Revenue"),
    getTranslations("Subscriptions.cycles"),
    getFormatter(),
    getLocale() as Promise<Locale>,
    getAllCountries(),
  ]);

  const none = t("none");
  const number = (value: number) => format.number(value);
  const percent = (value: number | null) =>
    value === null
      ? none
      : format.number(value / 100, {
          style: "percent",
          maximumFractionDigits: 1,
        });
  // "AED 2,112 · SAR 1,135": one amount per currency, never added together
  const perCurrency = (amounts: Money[]) =>
    amounts.length > 0
      ? amounts.map((money) => money.formatted).join(" · ")
      : none;

  // The API lists coming-soon countries too, all zeros. Only live countries
  // and ones with money in them are shown, and only their currencies
  const isLive = (code: string) => {
    const country = countries.find(
      (c) => c.code.toUpperCase() === code.toUpperCase(),
    );
    // Unknown status: shown
    return !country?.status || country.status === "live";
  };
  const byCountry = revenue.by_country.filter(
    (row) =>
      isLive(row.country) ||
      row.plans.length > 0 ||
      row.boosts_sold > 0 ||
      row.refunds.count > 0 ||
      [
        row.mrr,
        row.arr,
        row.subscriptions_revenue,
        row.boosts_revenue,
        row.refunds.amount,
        row.vat_collected,
      ].some((money) => money.amount !== 0),
  );
  const totals = revenue.totals.filter((total) =>
    byCountry.some((row) => row.mrr.currency === total.currency),
  );

  // The totals have no subscriptions revenue, so it's summed here, per
  // currency. A currency with one country keeps the API's own formatting
  const byCurrency = new Map<string, Money[]>();
  for (const { subscriptions_revenue: money } of byCountry) {
    byCurrency.set(money.currency, [
      ...(byCurrency.get(money.currency) ?? []),
      money,
    ]);
  }
  const subscriptionsTotal = [...byCurrency.values()].map((group): Money => {
    if (group.length === 1) return group[0];
    const amount = group.reduce((sum, money) => sum + money.amount, 0);
    const currency = group[0].currency;
    return {
      amount,
      currency,
      formatted: format.number(amount, { style: "currency", currency }),
    };
  });

  const countryName = (code: string) =>
    countries.find((c) => c.code.toUpperCase() === code.toUpperCase())?.name[
      locale
    ] ?? code;
  const planName = (key: string) =>
    plans.find((plan) => plan.key === key)?.name[locale] ?? key;
  // A cycle the dashboard doesn't know yet reads as the API sent it
  const cycleName = (cycle: string) =>
    (BILLING_CYCLES as readonly string[]).includes(cycle)
      ? tCycles(cycle as BillingCycle)
      : cycle;

  const { churn, trial_conversion: trials } = revenue;
  const manyCountries = byCountry.length > 1;
  const planRows = byCountry.flatMap((row) =>
    row.plans.map((plan) => ({
      country: row.country,
      currency: row.mrr.currency,
      ...plan,
    })),
  );

  // Payments per channel. Countries without the breakdown (an API before
  // DH-153) and channels with no payments are left out
  const sourceRows = byCountry.flatMap((row) =>
    (row.by_source ?? [])
      .filter((source) => source.payments > 0 || source.gross.amount !== 0)
      .map((source) => ({ country: row.country, ...source })),
  );

  // The tables as CSV: plain amounts with a currency column, so a
  // spreadsheet can add them up. Named after the country and period shown,
  // e.g. revenue-by-country-ae-30d.csv
  const scope =
    revenue.countries.length === 1
      ? revenue.countries[0].toLowerCase()
      : "all";
  const filename = (table: string) =>
    `revenue-${table}-${scope}-${revenue.range.key}.csv`;
  const countryCsv: CsvCell[][] = [
    [
      t("columns.country"),
      t("columns.currency"),
      t("columns.mrr"),
      t("columns.arr"),
      t("columns.subscriptions"),
      t("columns.boosts"),
      t("columns.boostsSold"),
      t("columns.refunds"),
      t("columns.refundsCount"),
      t("columns.vat"),
    ],
    ...byCountry.map((row) => [
      countryName(row.country),
      row.mrr.currency,
      row.mrr.amount,
      row.arr.amount,
      row.subscriptions_revenue.amount,
      row.boosts_revenue.amount,
      row.boosts_sold,
      row.refunds.amount.amount,
      row.refunds.count,
      row.vat_collected.amount,
    ]),
  ];
  const plansCsv: CsvCell[][] = [
    [
      t("columns.country"),
      t("columns.currency"),
      t("columns.plan"),
      t("columns.cycle"),
      t("columns.activeSubscriptions"),
      t("columns.mrr"),
    ],
    ...planRows.map((row) => [
      countryName(row.country),
      row.currency,
      planName(row.plan),
      cycleName(row.cycle),
      row.subscriptions,
      row.mrr.amount,
    ]),
  ];
  const sourcesCsv: CsvCell[][] = [
    [
      t("columns.country"),
      t("columns.currency"),
      t("columns.source"),
      t("columns.payments"),
      t("columns.gross"),
      t("columns.vat"),
      t("columns.storeFee"),
      t("columns.net"),
    ],
    ...sourceRows.map((row) => [
      countryName(row.country),
      row.gross.currency,
      row.source_label,
      row.payments,
      row.gross.amount,
      row.vat.amount,
      row.store_fee.amount,
      row.net.amount,
    ]),
  ];

  return (
    <div className="flex flex-col gap-6">
      <StatGroup title={t("groups.recurring")} className="lg:grid-cols-4">
        <StatTile
          label={t("stats.mrr")}
          value={perCurrency(totals.map((row) => row.mrr))}
          hint={t("stats.mrrHint")}
        />
        <StatTile
          label={t("stats.arr")}
          value={perCurrency(totals.map((row) => row.arr))}
          hint={t("stats.arrHint")}
        />
        <StatTile
          label={t("stats.churn")}
          value={percent(churn.percent)}
          hint={t("stats.churnHint", {
            ended: number(churn.ended),
            paying: number(churn.paying_at_start),
          })}
        />
        <StatTile
          label={t("stats.trialConversion")}
          value={percent(trials.percent)}
          hint={t("stats.trialConversionHint", {
            converted: number(trials.converted),
            ended: number(trials.trials_ended),
          })}
        />
      </StatGroup>

      <StatGroup title={t("groups.period")} className="lg:grid-cols-4">
        <StatTile
          label={t("stats.subscriptions")}
          value={perCurrency(subscriptionsTotal)}
          hint={t("stats.beforeVat")}
        />
        <StatTile
          label={t("stats.boosts")}
          value={perCurrency(totals.map((row) => row.boosts_revenue))}
          hint={t("stats.beforeVat")}
        />
        <StatTile
          label={t("stats.refunds")}
          value={perCurrency(totals.map((row) => row.refunds))}
        />
        <StatTile
          label={t("stats.vat")}
          value={perCurrency(totals.map((row) => row.vat_collected))}
        />
      </StatGroup>

      <Panel
        title={t("byCountry.title")}
        description={t("byCountry.description")}
        action={
          byCountry.length > 0 && (
            <CsvDownloadButton
              rows={countryCsv}
              filename={filename("by-country")}
              label={t("exportCsv")}
            />
          )
        }
      >
        {byCountry.length === 0 ? (
          <p className="py-4 text-xs text-muted-foreground">
            {t("byCountry.empty")}
          </p>
        ) : (
          <Table className="text-[13px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>{t("columns.country")}</TableHead>
                <TableHead className="text-end">{t("columns.mrr")}</TableHead>
                <TableHead className="text-end">{t("columns.arr")}</TableHead>
                <TableHead className="text-end">
                  {t("columns.subscriptions")}
                </TableHead>
                <TableHead className="text-end">
                  {t("columns.boosts")}
                </TableHead>
                <TableHead className="text-end">
                  {t("columns.refunds")}
                </TableHead>
                <TableHead className="text-end">{t("columns.vat")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="tabular-nums">
              {byCountry.map((row) => (
                <TableRow key={row.country}>
                  <TableCell className="font-medium">
                    {countryName(row.country)}
                  </TableCell>
                  <TableCell className="text-end">
                    {row.mrr.formatted}
                  </TableCell>
                  <TableCell className="text-end">
                    {row.arr.formatted}
                  </TableCell>
                  <TableCell className="text-end">
                    {row.subscriptions_revenue.formatted}
                  </TableCell>
                  <TableCell className="text-end">
                    {row.boosts_revenue.formatted}
                    <span className="ms-1.5 text-xs text-muted-foreground">
                      {t("columns.sold", { count: row.boosts_sold })}
                    </span>
                  </TableCell>
                  <TableCell className="text-end">
                    {row.refunds.amount.formatted}
                    <span className="ms-1.5 text-xs text-muted-foreground">
                      {t("columns.refundCount", { count: row.refunds.count })}
                    </span>
                  </TableCell>
                  <TableCell className="text-end">
                    {row.vat_collected.formatted}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Panel
        title={t("plans.title")}
        description={t("plans.description")}
        action={
          planRows.length > 0 && (
            <CsvDownloadButton
              rows={plansCsv}
              filename={filename("plans")}
              label={t("exportCsv")}
            />
          )
        }
      >
        {planRows.length === 0 ? (
          <p className="py-4 text-xs text-muted-foreground">
            {t("plans.empty")}
          </p>
        ) : (
          <Table className="text-[13px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {manyCountries && <TableHead>{t("columns.country")}</TableHead>}
                <TableHead>{t("columns.plan")}</TableHead>
                <TableHead>{t("columns.cycle")}</TableHead>
                <TableHead className="text-end">
                  {t("columns.activeSubscriptions")}
                </TableHead>
                <TableHead className="text-end">{t("columns.mrr")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="tabular-nums">
              {planRows.map((row) => (
                <TableRow key={`${row.country}-${row.plan}-${row.cycle}`}>
                  {manyCountries && (
                    <TableCell>{countryName(row.country)}</TableCell>
                  )}
                  <TableCell className="font-medium">
                    {planName(row.plan)}
                  </TableCell>
                  <TableCell>{cycleName(row.cycle)}</TableCell>
                  <TableCell className="text-end">
                    {number(row.subscriptions)}
                  </TableCell>
                  <TableCell className="text-end">
                    {row.mrr.formatted}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Panel
        title={t("sources.title")}
        description={t("sources.description")}
        action={
          sourceRows.length > 0 && (
            <CsvDownloadButton
              rows={sourcesCsv}
              filename={filename("by-source")}
              label={t("exportCsv")}
            />
          )
        }
      >
        {sourceRows.length === 0 ? (
          <p className="py-4 text-xs text-muted-foreground">
            {t("sources.empty")}
          </p>
        ) : (
          <Table className="text-[13px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {manyCountries && <TableHead>{t("columns.country")}</TableHead>}
                <TableHead>{t("columns.source")}</TableHead>
                <TableHead className="text-end">
                  {t("columns.payments")}
                </TableHead>
                <TableHead className="text-end">{t("columns.gross")}</TableHead>
                <TableHead className="text-end">{t("columns.vat")}</TableHead>
                <TableHead className="text-end">
                  {t("columns.storeFee")}
                </TableHead>
                <TableHead className="text-end">{t("columns.net")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="tabular-nums">
              {sourceRows.map((row) => (
                <TableRow key={`${row.country}-${row.source}`}>
                  {manyCountries && (
                    <TableCell>{countryName(row.country)}</TableCell>
                  )}
                  <TableCell className="font-medium">
                    {row.source_label}
                  </TableCell>
                  <TableCell className="text-end">
                    {number(row.payments)}
                  </TableCell>
                  <TableCell className="text-end">
                    {row.gross.formatted}
                  </TableCell>
                  <TableCell className="text-end">{row.vat.formatted}</TableCell>
                  <TableCell className="text-end">
                    {row.store_fee.formatted}
                  </TableCell>
                  <TableCell className="text-end font-medium">
                    {row.net.formatted}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <PeriodNote range={revenue.range} generatedAt={revenue.generated_at} />
    </div>
  );
}
