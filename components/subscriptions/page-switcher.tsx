"use client";

import { CreditCard, Receipt, Store, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import PageTabs from "@/components/reusable/page-tabs";

const PAGES: {
  href: string;
  label: "subscriptions" | "payments" | "appStores";
  icon: LucideIcon;
}[] = [
  { href: "/subscriptions", label: "subscriptions", icon: CreditCard },
  { href: "/subscriptions/payments", label: "payments", icon: Receipt },
  { href: "/subscriptions/app-stores", label: "appStores", icon: Store },
];

// Store plans, the payments they made and the app store links, one page each
export default function SubscriptionsPageSwitcher() {
  const t = useTranslations("Subscriptions.switcher");

  return (
    <PageTabs
      label={t("label")}
      tabs={PAGES.map((page) => ({ ...page, label: t(page.label) }))}
    />
  );
}
