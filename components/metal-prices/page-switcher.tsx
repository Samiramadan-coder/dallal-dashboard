"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import PageTabs from "@/components/reusable/page-tabs";

const PAGES: {
  href: string;
  label: "prices" | "heldForReview" | "marginHours" | "historyLogs";
}[] = [
  {
    href: "/metal-prices",
    label: "prices",
  },
  {
    href: "/metal-prices/held-for-review",
    label: "heldForReview",
  },
  {
    href: "/metal-prices/margin-hours",
    label: "marginHours",
  },
  {
    href: "/metal-prices/history-logs",
    label: "historyLogs",
  },
];

// `heldCount`: prices waiting for review, shown on their tab so they're
// seen from any tab of the section
export default function PageSwitcher({ heldCount }: { heldCount: number }) {
  const t = useTranslations("MetalPrices.switcher");

  return (
    <PageTabs
      look="line"
      label={t("label")}
      tabs={PAGES.map(({ href, label }) => ({
        href,
        label: t(label),
        badge: label === "heldForReview" && heldCount > 0 && (
          <Badge className="tabular-nums">
            <span aria-hidden>{heldCount}</span>
            <span className="sr-only">
              {t("heldCount", { count: heldCount })}
            </span>
          </Badge>
        ),
      }))}
    />
  );
}
