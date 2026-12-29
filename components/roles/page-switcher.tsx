"use client";

import { ShieldCheck, UserCog, type LucideIcon } from "lucide-react";

import { useTranslations } from "next-intl";
import PageTabs from "@/components/reusable/page-tabs";

const PAGES: { href: string; label: "roles" | "admins"; icon: LucideIcon }[] = [
  { href: "/roles", label: "roles", icon: ShieldCheck },
  { href: "/roles/admins", label: "admins", icon: UserCog },
];

export default function PageSwitcher({
  // admins.view: without it the Admins tab would only lead to a 403
  showAdmins,
}: {
  showAdmins: boolean;
}) {
  const t = useTranslations("Roles.switcher");
  const pages = PAGES.filter((page) => showAdmins || page.label !== "admins");

  // A single tab has nothing to switch to
  if (pages.length < 2) return null;

  return (
    <PageTabs
      label={t("label")}
      tabs={pages.map((page) => ({ ...page, label: t(page.label) }))}
    />
  );
}
