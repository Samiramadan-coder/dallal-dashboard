"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import PageTabs from "@/components/reusable/page-tabs";

const PAGES: {
  href: string;
  label:
    | "countries"
    | "plansPricing"
    | "durationsLimits"
    | "reviewRules"
    | "penalties"
    | "safetyCompliance";
}[] = [
  { href: "/settings", label: "countries" },
  { href: "/settings/plans-pricing", label: "plansPricing" },
  { href: "/settings/durations-limits", label: "durationsLimits" },
  { href: "/settings/review-rules", label: "reviewRules" },
  { href: "/settings/penalties", label: "penalties" },
  { href: "/settings/safety-compliance", label: "safetyCompliance" },
];

// The tab a path belongs to. Anything not under another tab, like a
// country's cities (/settings/countries/…), is the Countries tab
function activeHref(pathname: string) {
  return (
    PAGES.find(
      ({ href }) =>
        href !== "/settings" &&
        (pathname === href || pathname.startsWith(`${href}/`)),
    )?.href ?? "/settings"
  );
}

export default function PageSwitcher() {
  const t = useTranslations("Settings.switcher");
  const pathname = usePathname();

  return (
    <PageTabs
      look="line"
      label={t("label")}
      active={activeHref(pathname)}
      tabs={PAGES.map(({ href, label }) => ({ href, label: t(label) }))}
    />
  );
}
