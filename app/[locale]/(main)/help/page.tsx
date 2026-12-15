import { getTranslations } from "next-intl/server";

import { getCurrentAdmin } from "@/lib/admin";
import { navigation } from "@/constants/dashboard-layout";
import { pageGuides } from "@/constants/page-guides";
import type { NavigationKey } from "@/types/dashboard-layout";
import PageHeader from "@/components/reusable/page-header";
import HelpGuide, { type HelpPage } from "@/components/help/help-guide";

// The roles the guide explains. Same slugs as layout.header.roles
const ROLES = [
  "super_admin",
  "admin",
  "moderator",
  "verification_officer",
  "finance",
  "support_agent",
];

// The order to learn the pages in (from the prototype), which is not the
// sidebar's: e.g. Verifications before Users and Stores
const LEARNING_ORDER: NavigationKey[] = [
  "overview",
  "analytics",
  "listings",
  "sellRequests",
  "market",
  "deals",
  "conversations",
  "reviews",
  "verifications",
  "users",
  "stores",
  "reports",
  "support",
  "subscriptions",
  "boosts",
  "revenue",
  "metalPrices",
  "notifications",
  "cms",
  "site",
  "roles",
  "settings",
  "auditLog",
];

// Open to every admin: it explains the modules, it changes nothing
export default async function Page() {
  const [admin, t] = await Promise.all([
    getCurrentAdmin(),
    getTranslations("layout"),
  ]);

  const links = new Map(
    navigation().flatMap((item) =>
      item.type === "link" ? [[item.key, item] as const] : [],
    ),
  );

  const pages: HelpPage[] = LEARNING_ORDER.flatMap((key) => {
    const link = links.get(key);
    return link && pageGuides[key]
      ? [{ key, href: link.href, label: t(link.label) }]
      : [];
  });

  return (
    <>
      <PageHeader page="help" />
      <HelpGuide pages={pages} roles={ROLES} currentRoles={admin.roles} />
    </>
  );
}
