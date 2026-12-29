import { useFormatter, useTranslations } from "next-intl";

import StatusBadge from "@/components/reusable/status-badge";

// The feed settings shared by every market (GET /metal-sources). Read only:
// the dashboard can't change them yet
export default function FeedSettings({
  marketOpen,
  refreshMinutes,
  guardPercent,
}: {
  marketOpen: boolean;
  refreshMinutes: number;
  guardPercent: number;
}) {
  const t = useTranslations("MetalPrices.marginHours.settings");
  const format = useFormatter();

  const items = [
    {
      label: t("market"),
      value: (
        <StatusBadge
          status={marketOpen ? "open" : "closed"}
          label={marketOpen ? t("marketOpen") : t("marketClosed")}
        />
      ),
      hint: t("marketHint"),
    },
    {
      label: t("refresh"),
      value: t("refreshValue", { minutes: refreshMinutes }),
      hint: t("refreshHint"),
    },
    {
      label: t("guard"),
      value: format.number(guardPercent / 100, {
        style: "percent",
        maximumFractionDigits: 2,
      }),
      hint: t("guardHint"),
    },
  ];

  return (
    <section
      aria-label={t("title")}
      className="grid gap-3 rounded-xl border border-border bg-card p-5 sm:grid-cols-3"
    >
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-1">
          <p className="text-xs text-muted-foreground">{item.label}</p>
          <div className="text-base font-bold text-foreground tabular-nums">
            {item.value}
          </div>
          <p className="text-[11px] text-muted-foreground">{item.hint}</p>
        </div>
      ))}
    </section>
  );
}
