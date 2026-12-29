"use client";

import { BadgeCheck, Store, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import PageTabs from "@/components/reusable/page-tabs";

const PAGES: {
  href: string;
  label: "individuals" | "merchants";
  icon: LucideIcon;
}[] = [
  { href: "/verifications", label: "individuals", icon: BadgeCheck },
  { href: "/verifications/merchants", label: "merchants", icon: Store },
];

// Individuals' identities and merchant applications: two queues, two pages
export default function VerificationsPageSwitcher() {
  const t = useTranslations("Verifications.switcher");

  return (
    <PageTabs
      label={t("label")}
      tabs={PAGES.map((page) => ({ ...page, label: t(page.label) }))}
    />
  );
}
