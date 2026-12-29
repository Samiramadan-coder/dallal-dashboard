"use client";

import { useTranslations } from "next-intl";
import PageTabs from "@/components/reusable/page-tabs";
import { CMS_PAGES } from "./pages";

export default function PageSwitcher() {
  const t = useTranslations("Cms.switcher");

  return (
    <PageTabs
      label={t("label")}
      tabs={CMS_PAGES.map((page) => ({ ...page, label: t(page.label) }))}
    />
  );
}
