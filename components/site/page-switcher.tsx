"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SITE_PAGES } from "./pages";

export default function PageSwitcher() {
  const t = useTranslations("Site.switcher");
  const pathname = usePathname();
  // The country carries over, so switching tabs stays on the same one
  const country = useSearchParams().get("country");

  return (
    // Controlled by the URL (next-intl's usePathname has no locale prefix):
    // each trigger is a Link, so navigating is what changes the active tab
    <Tabs value={pathname}>
      <TabsList
        aria-label={t("label")}
        className="h-auto group-data-horizontal/tabs:h-auto max-w-full gap-1 overflow-x-auto overflow-y-hidden rounded-xl p-1.5"
      >
        {SITE_PAGES.map(({ href, label, icon: Icon }) => (
          <TabsTrigger
            key={href}
            value={href}
            asChild
            className="h-9 flex-none gap-2 rounded-lg px-3.5 text-muted-foreground data-active:bg-card data-active:font-semibold data-active:text-secondary dark:data-active:text-secondary"
          >
            <Link
              href={
                country ? { pathname: href, query: { country } } : href
              }
            >
              <Icon aria-hidden />
              {t(label)}
            </Link>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
