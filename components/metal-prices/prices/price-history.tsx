"use client";

import { useId } from "react";
import { useSearchParams } from "next/navigation";
import { ChartLineIcon } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { usePathname, useRouter } from "@/i18n/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import EmptyState from "@/components/reusable/empty-state";
import type { PriceUnit } from "@/constants/metal-prices";
import type { PriceHistory } from "@/types/metal-prices";

const TICK = { fill: "var(--muted-foreground)", fontSize: 11 };

type Point = PriceHistory["points"][number];

// One grade's daily price over the last month. The grade lives in the URL
// (?grade=gold_21), like the market and unit, so the server page fetches
// its history. Amounts are already in `unit`
export default function PriceHistoryChart({
  history,
  unit,
  grades,
  grade,
}: {
  history: PriceHistory;
  unit: PriceUnit;
  // Every grade of the market, keyed "<metal>_<karat>"
  grades: { key: string; label: string }[];
  grade: string;
}) {
  const id = useId();
  const locale = useLocale();
  const format = useFormatter();
  const t = useTranslations("MetalPrices.prices");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rtl = locale === "ar";

  const { currency, points, change_pct: change, high, low } = history;

  const money = (amount: number) =>
    format.number(amount, { style: "currency", currency });

  // Each point is a day's last price, stamped 23:59:59 UTC. Read in UTC so
  // it keeps its own day; a Gulf time zone would push it to the next one
  const formatDay = (at: string, withYear = false) =>
    format.dateTime(new Date(at), {
      day: "numeric",
      month: "short",
      year: withYear ? "numeric" : undefined,
      timeZone: "UTC",
    });

  const selectGrade = (value: string) => {
    const query = Object.fromEntries(searchParams.entries());
    router.replace({ pathname, query: { ...query, grade: value } }, {
      scroll: false,
    });
  };

  function HistoryTooltip({
    active,
    payload,
  }: {
    active?: boolean;
    // Recharts passes each series; `payload` on it is the hovered day
    payload?: ReadonlyArray<{ payload?: unknown }>;
  }) {
    const point = payload?.[0]?.payload as Point | undefined;
    if (!active || !point) return null;

    return (
      <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
        <p className="font-semibold text-foreground tabular-nums">
          {money(point.price)}
        </p>
        <p className="mt-0.5 text-muted-foreground">
          {formatDay(point.at, true)}
        </p>
      </div>
    );
  }

  const stats = [
    {
      label: t("history.change"),
      value:
        change === null ? (
          "—"
        ) : (
          <span
            dir="ltr"
            className={change >= 0 ? "text-secondary" : "text-destructive"}
          >
            {format.number(change / 100, {
              style: "percent",
              maximumFractionDigits: 2,
              signDisplay: "always",
            })}
          </span>
        ),
    },
    { label: t("history.high"), value: high ? money(high.amount) : "—" },
    { label: t("history.low"), value: low ? money(low.amount) : "—" },
  ];

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={`${id}-title`} className="text-sm font-bold text-foreground">
            {t("history.title")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("history.subtitle", {
              grade: history.label,
              unit: t(`units.${unit}`),
            })}
          </p>
        </div>

        <Select value={grade} onValueChange={selectGrade}>
          <SelectTrigger
            aria-label={t("history.grade")}
            className="h-9 w-40 bg-card"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {grades.map((option) => (
              <SelectItem key={option.key} value={option.key}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {points.length === 0 ? (
        <EmptyState
          framed
          size="compact"
          icon={ChartLineIcon}
          title={t("history.empty")}
        />
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-3">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-border px-3 py-2"
              >
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="text-sm font-bold text-foreground tabular-nums">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>

          <div aria-hidden className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={points}
                margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
              >
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="at"
                  reversed={rtl}
                  tick={TICK}
                  tickLine={false}
                  axisLine={{ stroke: "var(--border)" }}
                  minTickGap={24}
                  tickFormatter={(at: string) => formatDay(at)}
                />
                <YAxis
                  orientation={rtl ? "right" : "left"}
                  // A price line reads its moves, not its distance from zero
                  domain={["auto", "auto"]}
                  tick={TICK}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(value: number) =>
                    format.number(value, { maximumSignificantDigits: 4 })
                  }
                />
                <Tooltip
                  cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }}
                  isAnimationActive={false}
                  content={HistoryTooltip}
                />
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  // Days are few while the history fills up: mark each one
                  dot={{
                    r: 4,
                    fill: "var(--primary)",
                    stroke: "var(--card)",
                    strokeWidth: 2,
                  }}
                  activeDot={{
                    r: 5,
                    fill: "var(--primary)",
                    stroke: "var(--card)",
                    strokeWidth: 2,
                  }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* The chart's numbers for screen readers */}
          <table className="sr-only">
            <caption>
              {t("history.title")}, {history.label}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t("history.date")}</th>
                <th scope="col">{t("history.price")}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.at}>
                  <th scope="row">{formatDay(point.at, true)}</th>
                  <td>{money(point.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
