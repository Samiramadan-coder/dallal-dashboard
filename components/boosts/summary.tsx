import { getFormatter, getTranslations } from "next-intl/server";

import type { BoostSummary } from "@/types/boosts";

// What is running now, and what the period (30 days by default) brought
export default async function Summary({ summary }: { summary: BoostSummary }) {
  const t = await getTranslations("Boosts.summary");
  const format = await getFormatter();
  const { active, revenue, credits, granted } = summary;
  const date = (value: string) =>
    format.dateTime(new Date(value), {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const period = t("period", {
    from: date(summary.from),
    to: date(summary.to),
  });

  const cards = [
    {
      label: t("running"),
      value: format.number(active.total),
      hint: active.by_type
        .map((item) => `${item.type_label} ${format.number(item.count)}`)
        .join(" · "),
    },
    {
      label: t("revenue"),
      value: revenue.map((item) => item.total.formatted).join(" · ") || "—",
      hint: [
        ...revenue.flatMap((item) =>
          item.by_type
            .filter((type) => type.count > 0)
            .map((type) => `${type.type_label} ${type.amount.formatted}`),
        ),
        period,
      ].join(" · "),
    },
    {
      label: t("credits"),
      value: format.number(credits.used),
      hint: t("freeFeatured", { count: credits.free_featured_used }),
    },
    { label: t("granted"), value: format.number(granted), hint: period },
  ];

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <li
          key={card.label}
          className="flex flex-col gap-1 rounded-xl border border-border bg-card p-4"
        >
          <span className="text-xs text-muted-foreground">{card.label}</span>
          <span className="text-2xl font-semibold text-foreground tabular-nums">
            {card.value}
          </span>
          <span className="text-[11px] text-muted-foreground">{card.hint}</span>
        </li>
      ))}
    </ul>
  );
}
