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

  // The totals have no subscriptions revenue, so it's summed here, per
  // currency. A currency with one country keeps the API's own formatting
  const byCurrency = new Map<string, Money[]>();
  for (const { subscriptions_revenue: money } of revenue.by_country) {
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

  const { totals, churn, trial_conversion: trials } = revenue;
  const manyCountries = revenue.by_country.length > 1;
  const planRows = revenue.by_country.flatMap((row) =>
    row.plans.map((plan) => ({ country: row.country, ...plan })),
  );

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
      >
        {revenue.by_country.length === 0 ? (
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
              {revenue.by_country.map((row) => (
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

      <Panel title={t("plans.title")} description={t("plans.description")}>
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

      <PeriodNote range={revenue.range} generatedAt={revenue.generated_at} />
    </div>
  );
}
