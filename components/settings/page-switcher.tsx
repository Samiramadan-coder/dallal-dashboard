"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
    // Controlled by the URL (next-intl's usePathname has no locale prefix):
    // each trigger is a Link, so navigating is what changes the active tab
    <Tabs value={activeHref(pathname)}>
      <TabsList
        variant="line"
        aria-label={t("label")}
        className="h-auto group-data-horizontal/tabs:h-auto w-full justify-start gap-2 overflow-x-auto overflow-y-hidden border-b border-border p-0"
      >
        {PAGES.map(({ href, label }) => (
          <TabsTrigger
            key={href}
            value={href}
            asChild
            className="h-11 flex-none gap-2 px-4 text-muted-foreground after:bg-secondary group-data-horizontal/tabs:after:-bottom-px data-active:font-semibold data-active:text-secondary dark:data-active:text-secondary"
          >
            <Link href={href}>{t(label)}</Link>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
