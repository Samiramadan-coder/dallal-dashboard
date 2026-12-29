"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import PageTabs from "@/components/reusable/page-tabs";
import { SITE_PAGES } from "./pages";

export default function PageSwitcher() {
  const t = useTranslations("Site.switcher");
  // The country carries over, so switching tabs stays on the same one
  const country = useSearchParams().get("country");

  return (
    <PageTabs
      label={t("label")}
      tabs={SITE_PAGES.map((page) => ({
        ...page,
        label: t(page.label),
        link: country ? { pathname: page.href, query: { country } } : undefined,
      }))}
    />
  );
}
