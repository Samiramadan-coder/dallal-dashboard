"use client";

import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Link, usePathname } from "@/i18n/navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type PageTab = {
  // The page's path, without a locale prefix
  href: string;
  label: string;
  icon?: LucideIcon;
  // After the label, e.g. a count
  badge?: ReactNode;
  // Where the link goes, when it carries more than the path
  link?: ComponentProps<typeof Link>["href"];
};

// "pill" for the pages of a section, "line" for a long row of them
const STYLES = {
  pill: {
    list: "max-w-full gap-1 rounded-xl p-1.5",
    tab: "h-9 rounded-lg px-3.5 data-active:bg-card",
  },
  line: {
    list: "w-full justify-start gap-2 border-b border-border p-0",
    tab: "h-11 px-4 after:bg-secondary group-data-horizontal/tabs:after:-bottom-px",
  },
};

// Tabs that are pages. The URL picks the active one (next-intl's
// usePathname has no locale prefix) and each tab is a Link, so navigating is
// what changes it
export default function PageTabs({
  label,
  tabs,
  look = "pill",
  active,
}: {
  // Names the list for screen readers
  label: string;
  tabs: PageTab[];
  look?: keyof typeof STYLES;
  // The active tab's href, when it isn't simply the current path
  active?: string;
}) {
  const pathname = usePathname();
  const styles = STYLES[look];

  return (
    <Tabs value={active ?? pathname}>
      <TabsList
        variant={look === "line" ? "line" : undefined}
        aria-label={label}
        className={cn(
          "h-auto group-data-horizontal/tabs:h-auto overflow-x-auto overflow-y-hidden",
          styles.list,
        )}
      >
        {tabs.map(({ href, label, icon: Icon, badge, link }) => (
          <TabsTrigger
            key={href}
            value={href}
            asChild
            className={cn(
              "flex-none gap-2 text-muted-foreground data-active:font-semibold data-active:text-secondary dark:data-active:text-secondary",
              styles.tab,
            )}
          >
            <Link href={link ?? href}>
              {Icon && <Icon aria-hidden />}
              {label}
              {badge}
            </Link>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
