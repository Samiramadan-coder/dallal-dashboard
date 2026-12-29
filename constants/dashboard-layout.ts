import { createElement, type ComponentType } from "react";
import {
  Bell,
  BookOpen,
  ChartColumn,
  Coins,
  CreditCard,
  DollarSign,
  FileText,
  Flag,
  HandCoins,
  Handshake,
  LayoutDashboard,
  LifeBuoy,
  ListFilter,
  Megaphone,
  MessagesSquare,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Users,
  Zap,
} from "lucide-react";
import type {
  DashboardNavigationGroup,
  DashboardNavigationItem,
  NavigationKey,
  NavigationSectionKey,
} from "@/types/dashboard-layout";
import type { Permission } from "@/types/roles";

const section = (key: NavigationSectionKey): DashboardNavigationItem => ({
  type: "label",
  key,
  label: `sidebar.navigation.sections.${key}`,
});

type LinkOptions = Pick<
  Extract<DashboardNavigationItem, { type: "link" }>,
  "permission" | "alert"
>;

const link = (
  key: NavigationKey,
  href: string,
  icon: ComponentType<{ className?: string }>,
  options: LinkOptions = {},
): DashboardNavigationItem => ({
  type: "link",
  key,
  label: `sidebar.navigation.links.${key}`,
  href,
  icon: createElement(icon, { className: "size-4" }),
  ...options,
});

// Every page in the sidebar. Each is hidden without its permission, and
// requirePage closes the page too. Only the landing pages (Overview,
// Analytics) are open to every admin. Pages the API has no section for yet
// use the closest one: sell requests and market → listings,
// boosts → subscriptions, CMS → catalog. The API files reviews under
// reports
export const navigation = (): DashboardNavigationItem[] => [
  section("main"),
  link("overview", "/", LayoutDashboard),
  link("analytics", "/analytics", ChartColumn),

  section("marketplace"),
  link("listings", "/listings", ListFilter, { permission: "listings.view" }),
  link("sellRequests", "/sell-requests", HandCoins, {
    permission: "listings.view",
    alert: true,
  }),
  link("market", "/market", ShoppingBag, {
    permission: "listings.view",
    alert: true,
  }),
  link("stores", "/stores", Store, { permission: "stores.view" }),
  link("deals", "/deals", Handshake, { permission: "deals.view" }),
  link("conversations", "/conversations", MessagesSquare, {
    permission: "conversations.view",
  }),
  link("reviews", "/reviews", Star, { permission: "reports.view" }),

  section("people"),
  link("users", "/users", Users, { permission: "users.view" }),
  link("verifications", "/verifications", ShieldCheck, {
    permission: "verifications.view",
    alert: true,
  }),
  link("reports", "/reports", Flag, {
    permission: "reports.view",
    alert: true,
  }),
  link("support", "/support", LifeBuoy, {
    permission: "support.view",
    alert: true,
  }),

  section("revenue"),
  link("revenue", "/revenue", DollarSign, { permission: "revenue.view" }),
  link("subscriptions", "/subscriptions", CreditCard, {
    permission: "subscriptions.view",
  }),
  link("boosts", "/boosts", Zap, { permission: "subscriptions.view" }),

  section("system"),
  link("metalPrices", "/metal-prices", Coins, {
    permission: "metal_prices.view",
  }),
  link("notifications", "/notifications", Bell, {
    permission: "notifications.view",
  }),
  link("cms", "/cms", FileText, { permission: "catalog.view" }),
  link("site", "/site", Megaphone, { permission: "marketing.view" }),
  link("roles", "/roles", ShieldAlert, { permission: "roles.view" }),
  link("settings", "/settings", Settings, { permission: "settings.view" }),
  link("auditLog", "/audit-log", ScrollText, {
    permission: "audit_logs.view",
  }),

  section("reference"),
  // Explains the modules; open to every admin
  link("help", "/help", BookOpen),
];

export function canSee(
  item: DashboardNavigationItem,
  permissions: readonly Permission[],
): boolean {
  if (item.type !== "link" || !item.permission) return true;
  const required = Array.isArray(item.permission)
    ? item.permission
    : [item.permission];
  return required.some((permission) => permissions.includes(permission));
}

// The pages these permissions open, in the sidebar's order
export const pagesFor = (permissions: readonly Permission[]): NavigationKey[] =>
  navigation().flatMap((item) =>
    item.type === "link" && canSee(item, permissions) ? [item.key] : [],
  );

// The sidebar for one admin: each section with the links they may open.
// Sections left with no links are dropped
export function navigationGroupsFor(
  permissions: readonly Permission[],
): DashboardNavigationGroup[] {
  const groups: DashboardNavigationGroup[] = [];

  for (const item of navigation()) {
    if (item.type === "label") {
      groups.push({ key: item.key, label: item.label, links: [] });
    } else if (canSee(item, permissions)) {
      groups.at(-1)?.links.push(item);
    }
  }

  return groups.filter((group) => group.links.length > 0);
}
