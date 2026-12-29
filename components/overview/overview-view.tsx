import { ArrowRightIcon } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { StatGroup, StatTile } from "@/components/insights/stat-tile";
import PeriodNote from "@/components/insights/period-note";
import { canSee, navigation } from "@/constants/dashboard-layout";
import type { Permission } from "@/types/roles";
import type { NavigationKey } from "@/types/dashboard-layout";
import {
  OVERVIEW_QUEUES,
  type DashboardOverview,
  type OverviewQueue,
} from "@/types/dashboard";

// Where each queue's number goes. `page` is the sidebar link whose
// permission opens it, for queues that live on a sub-page
const QUEUE_LINKS: Record<OverviewQueue, { href: string; page?: string }> = {
  verifications: { href: "/verifications" },
  store_applications: {
    href: "/verifications/merchants",
    page: "/verifications",
  },
  listings: { href: "/listings" },
  // Pending branches are approved from the store's drawer
  branches: { href: "/stores" },
  sell_requests: { href: "/sell-requests" },
  reports: { href: "/reports" },
};

// Pages admins open most from the overview, in sidebar order. Each shows
// only with its permission
const QUICK_LINKS: readonly NavigationKey[] = [
  "listings",
  "stores",
  "users",
  "support",
  "subscriptions",
  "metalPrices",
  "site",
  "auditLog",
];

// The overview: review queues that need a person, then today's numbers.
// A number links to its list only if the admin may open that page
export default async function OverviewView({
  overview,
  permissions,
}: {
  overview: DashboardOverview;
  permissions: readonly Permission[];
}) {
  const [t, tLayout, format] = await Promise.all([
    getTranslations("Overview"),
    getTranslations("layout"),
    getFormatter(),
  ]);

  const links = navigation();
  const shortcuts = links.flatMap((item) =>
    item.type === "link" &&
    QUICK_LINKS.includes(item.key) &&
    canSee(item, permissions)
      ? [item]
      : [],
  );
  const visible = (href: string, page = href) => {
    const item = links.find(
      (entry) => entry.type === "link" && entry.href === page,
    );
    return item && canSee(item, permissions) ? href : undefined;
  };

  const queues = OVERVIEW_QUEUES.flatMap((key) => {
    const count = overview.queues[key];
    if (count === undefined) return [];
    const link = QUEUE_LINKS[key];
    return [{ key, count, href: visible(link.href, link.page) }];
  });
  const open = queues.reduce((sum, queue) => sum + queue.count, 0);

  const number = (value: number) => format.number(value);
  const mrr = overview.mrr;

  return (
    <div className="flex flex-col gap-6">
      {queues.length > 0 && (
        <section
          aria-labelledby="needs-attention"
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2
              id="needs-attention"
              className="text-sm font-semibold text-foreground"
            >
              {t("attention.title")}
            </h2>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-semibold",
                open > 0
                  ? "bg-destructive/10 text-destructive"
                  : "bg-secondary/10 text-secondary",
              )}
            >
              {open > 0
                ? t("attention.open", { count: open })
                : t("attention.clear")}
            </span>
          </div>

          {/* The negative margins clip the last row's and column's borders */}
          <ul className="-me-px -mb-px grid sm:grid-cols-2 lg:grid-cols-3">
            {queues.map((queue) => (
              <li key={queue.key} className="border-e border-b border-border">
                <QueueRow
                  count={number(queue.count)}
                  empty={queue.count === 0}
                  label={t(`queues.${queue.key}`)}
                  href={queue.href}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <StatGroup title={t("groups.growth")}>
          <StatTile
            label={t("stats.newUsersToday")}
            value={number(overview.new_users.today)}
            href={visible("/users")}
          />
          <StatTile
            label={t("stats.newUsersWeek")}
            value={number(overview.new_users.last_7_days)}
            href={visible("/users")}
          />
        </StatGroup>

        <StatGroup title={t("groups.marketplace")}>
          <StatTile
            label={t("stats.activeListings")}
            value={number(overview.active_listings)}
            href={visible("/listings?status=active", "/listings")}
          />
          <StatTile
            label={t("stats.openSellRequests")}
            value={number(overview.open_sell_requests)}
            hint={t("stats.openSellRequestsHint")}
            href={visible("/sell-requests?status=open", "/sell-requests")}
          />
        </StatGroup>

        <StatGroup title={t("groups.money")}>
          <StatTile
            label={t("stats.trialsEnding")}
            value={number(overview.trials_ending)}
            hint={t("stats.trialsEndingHint")}
            href={visible("/subscriptions?status=trialing", "/subscriptions")}
          />
          {/* Only sent with revenue.view */}
          {mrr && (
            <StatTile
              label={t("stats.mrr")}
              value={
                mrr.length > 0
                  ? mrr.map((money) => money.formatted).join(" · ")
                  : number(0)
              }
              hint={t("stats.mrrHint")}
              href={visible("/revenue")}
            />
          )}
        </StatGroup>
      </div>

      {shortcuts.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-sm font-semibold text-foreground">
            {t("quickLinks")}
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {shortcuts.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="flex h-full items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-secondary/40 focus-visible:border-secondary focus-visible:ring-3 focus-visible:ring-secondary/20 focus-visible:outline-none"
                >
                  <span
                    aria-hidden
                    className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary"
                  >
                    {item.icon}
                  </span>
                  <span className="min-w-0 truncate">
                    {tLayout(item.label)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <PeriodNote generatedAt={overview.generated_at} />
    </div>
  );
}

function QueueRow({
  count,
  empty,
  label,
  href,
}: {
  count: string;
  // Nothing waiting: the number is muted
  empty: boolean;
  label: string;
  href?: string;
}) {
  const content = (
    <>
      <span
        className={cn(
          "min-w-8 text-lg font-bold tabular-nums",
          empty ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {count}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm text-foreground">
        {label}
      </span>
      {href && (
        <ArrowRightIcon
          aria-hidden
          className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
        />
      )}
    </>
  );

  const className = "flex items-center gap-3 px-4 py-3";

  return href ? (
    <Link
      href={href}
      className={cn(
        className,
        "group transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
      )}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
