import { getTranslations } from "next-intl/server";

import { getCurrentAdmin } from "@/lib/admin";
import { getGuideLive } from "@/lib/guide";
import { figuresIn } from "@/lib/guide-text";
import { humanizeRole } from "@/lib/utils";
import type { CurrentAdmin } from "@/types/admin";
import type { GuideRole } from "@/types/guide";
import { navigation, pagesFor } from "@/constants/dashboard-layout";
import { helpWorkflows } from "@/constants/help-workflows";
import { pageGuides } from "@/constants/page-guides";
import type { NavigationKey } from "@/types/dashboard-layout";
import PageHeader from "@/components/reusable/page-header";
import HelpGuide, { type HelpPage } from "@/components/help/help-guide";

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

// For an admin who can't see the roles: their own, from their permissions.
// Several roles are one entry, as the permissions come merged
function ownRole(admin: CurrentAdmin): GuideRole[] {
  const [name] = admin.roles;
  if (!name) return [];

  const label = admin.roles
    .map((role) => admin.role_labels?.[role] ?? humanizeRole(role))
    .join(" · ");
  return [
    {
      name,
      label: { ar: label, en: label },
      pages: pagesFor(admin.permissions),
    },
  ];
}

// Open to every admin: it explains the modules, it changes nothing
export default async function Page() {
  const [admin, { roles, figures }, t] = await Promise.all([
    getCurrentAdmin(),
    getGuideLive(figuresIn([pageGuides, helpWorkflows])),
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
      <HelpGuide
        pages={pages}
        roles={roles ?? ownRole(admin)}
        figures={figures}
        currentRoles={admin.roles}
      />
    </>
  );
}
