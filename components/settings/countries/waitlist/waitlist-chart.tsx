"use client";

import { useId } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { WaitlistDay } from "./summarize";

const TICK = { fill: "var(--muted-foreground)", fontSize: 11 };
// Same margins and y-axis width in both charts, so their days line up
const MARGIN = { top: 4, right: 0, bottom: 0, left: 0 };
const Y_AXIS_WIDTH = 40;

// Daily sign-ups (bars) and the running total (line), as two charts on one
// time axis: one chart with two y-axes would make two unrelated scales look
// comparable
export default function WaitlistChart({ days }: { days: WaitlistDay[] }) {
  const locale = useLocale();
  const format = useFormatter();
  const t = useTranslations("Settings.Countries.Waitlist.Chart");
  const signupsId = useId();
  const totalId = useId();
  const rtl = locale === "ar";

  // Days are "YYYY-MM-DD" already in the country's time zone; read them as
  // UTC so the viewer's own zone can't shift them
  const formatDay = (date: string, withYear = false) =>
    format.dateTime(new Date(`${date}T00:00:00Z`), {
      day: "numeric",
      month: "short",
      year: withYear ? "numeric" : undefined,
      timeZone: "UTC",
    });

  const xAxis = (
    <XAxis
      dataKey="date"
      reversed={rtl}
      tick={TICK}
      tickLine={false}
      axisLine={{ stroke: "var(--border)" }}
      interval={4}
      tickFormatter={(date: string) => formatDay(date)}
    />
  );

  const yAxis = (
    <YAxis
      orientation={rtl ? "right" : "left"}
      allowDecimals={false}
      tick={TICK}
      tickLine={false}
      axisLine={false}
      width={Y_AXIS_WIDTH}
      tickFormatter={(value: number) => format.number(value)}
    />
  );

  // Same readout in both charts: the hovered chart's value leads
  function tooltip(lead: "count" | "total") {
    return function WaitlistTooltip({
      active,
      payload,
    }: {
      active?: boolean;
      // Recharts passes each series; `payload` on it is the hovered day
      payload?: ReadonlyArray<{ payload?: unknown }>;
    }) {
      const day = payload?.[0]?.payload as WaitlistDay | undefined;
      if (!active || !day) return null;

      const signups = t("signups", { count: day.count });
      const total = t("total", { count: format.number(day.total) });
      return (
        <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
          <p className="font-semibold text-foreground">
            {lead === "count" ? signups : total}
          </p>
          <p className="mt-0.5 text-muted-foreground">
            {formatDay(day.date, true)} · {lead === "count" ? total : signups}
          </p>
        </div>
      );
    };
  }

  const captionClass =
    "text-[11px] font-semibold tracking-wider text-muted-foreground uppercase";

  return (
    <div className="flex flex-col gap-6">
      <figure aria-labelledby={signupsId} className="flex flex-col gap-3">
        <figcaption id={signupsId} className={captionClass}>
          {t("title")}
        </figcaption>

        <div aria-hidden className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={days} margin={MARGIN} barCategoryGap={2}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              {xAxis}
              {yAxis}
              <Tooltip
                cursor={{ fill: "var(--muted)" }}
                isAnimationActive={false}
                content={tooltip("count")}
              />
              <Bar
                dataKey="count"
                fill="var(--primary)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
                activeBar={{ fillOpacity: 0.8 }}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>

      <figure aria-labelledby={totalId} className="flex flex-col gap-3">
        <figcaption id={totalId} className={captionClass}>
          {t("totalTitle")}
        </figcaption>

        <div aria-hidden className="h-32 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={days} margin={MARGIN}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              {xAxis}
              {yAxis}
              <Tooltip
                cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }}
                isAnimationActive={false}
                content={tooltip("total")}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="var(--secondary)"
                strokeWidth={2}
                dot={false}
                activeDot={{
                  r: 4,
                  fill: "var(--secondary)",
                  stroke: "var(--card)",
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </figure>

      {/* Both charts' numbers for screen readers */}
      <table className="sr-only">
        <caption>{t("title")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("date")}</th>
            <th scope="col">{t("count")}</th>
            <th scope="col">{t("runningTotal")}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <th scope="row">{formatDay(day.date, true)}</th>
              <td>{day.count}</td>
              <td>{day.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
