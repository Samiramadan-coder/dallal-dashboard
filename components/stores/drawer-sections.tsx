"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ExternalLinkIcon, StarIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { getStoreReports, getStoreReviews } from "@/lib/actions/stores";
import type { ActionResult } from "@/lib/api/errors";
import type { Listing } from "@/types/listings";
import type { StoreRecords, StoreTeamMember } from "@/types/stores";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { DrawerSection as Section } from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";

// The store drawer's lists: team, latest listings, reviews and reports

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;

const LIST =
  "flex flex-col divide-y divide-border rounded-lg border border-border";
const ROW = "flex flex-col gap-1 px-3 py-2.5 text-[13px]";
const HEAD = "flex flex-wrap items-center justify-between gap-2";
const META = "text-[11px] text-muted-foreground tabular-nums";

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

export function Team({ members }: { members: StoreTeamMember[] }) {
  const t = useTranslations("Stores.details");

  return (
    <Section title={t("team")}>
      {members.length === 0 ? (
        <Empty>{t("noTeam")}</Empty>
      ) : (
        <ul className={LIST}>
          {members.map((member) => (
            <li key={member.id} className={ROW}>
              <div className={HEAD}>
                <span className="flex items-center gap-2 font-semibold text-foreground">
                  {member.user?.name ?? member.display_name ?? "—"}
                  {member.status === "invited" && (
                    <StatusBadge status="pending" label={t("invited")} />
                  )}
                </span>
                <span className={META}>{member.role_label ?? member.role}</span>
              </div>
              {member.user && (
                <Link
                  href={`/users?q=${member.user.id}`}
                  className="flex items-center gap-1 self-start text-[11px] text-secondary underline-offset-2 hover:underline"
                >
                  <ExternalLinkIcon aria-hidden className="size-3" />
                  {t("openMember")}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export function LatestListings({ listings }: { listings: Listing[] }) {
  const t = useTranslations("Stores.details");
  const format = useFormatter();

  return (
    <Section title={t("listings")}>
      {listings.length === 0 ? (
        <Empty>{t("noListings")}</Empty>
      ) : (
        <ul className={LIST}>
          {listings.map((listing) => (
            <li key={listing.id} className={ROW}>
              <div className={HEAD}>
                <span className="font-semibold text-foreground">
                  {listing.title}
                </span>
                <StatusBadge
                  status={listing.status}
                  label={listing.status_label}
                />
              </div>
              <div className={HEAD}>
                <span className="text-foreground tabular-nums">
                  {listing.price?.formatted ?? "—"}
                </span>
                {listing.published_at && (
                  <span className={META}>
                    {format.dateTime(new Date(listing.published_at), DATE)}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export function Reviews({ storeId }: { storeId: number }) {
  const t = useTranslations("Stores.details");
  const format = useFormatter();

  return (
    <LoadedSection
      title={t("reviews")}
      empty={t("noReviews")}
      storeId={storeId}
      load={getStoreReviews}
      action={
        <Link
          href={`/reviews?store=${storeId}&visibility=all`}
          className="flex items-center gap-1 self-start text-[11px] text-secondary underline-offset-2 hover:underline"
        >
          <ExternalLinkIcon aria-hidden className="size-3" />
          {t("allReviews")}
        </Link>
      }
    >
      {(review) => (
        <li key={review.id} className={ROW}>
          <div className={HEAD}>
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <StarIcon
                aria-hidden
                className="size-3.5 fill-primary text-primary"
              />
              <span className="tabular-nums">
                {format.number(review.rating, { maximumFractionDigits: 1 })}
              </span>
              {review.reviewer?.name}
              {review.hidden && (
                <StatusBadge status="rejected" label={t("hidden")} />
              )}
            </span>
            <span className={META}>
              {format.dateTime(new Date(review.created_at), DATE)}
            </span>
          </div>
          {review.text && (
            <p className="leading-relaxed text-pretty text-foreground">
              {review.text}
            </p>
          )}
          {review.reply && (
            <p className="rounded-md bg-muted px-2 py-1.5 text-[12px] text-pretty text-foreground">
              <span className="font-semibold">{t("reply")}: </span>
              {review.reply.text}
            </p>
          )}
        </li>
      )}
    </LoadedSection>
  );
}

export function Reports({ storeId }: { storeId: number }) {
  const t = useTranslations("Stores.details");
  const format = useFormatter();

  return (
    <LoadedSection
      title={t("reports")}
      empty={t("noReports")}
      storeId={storeId}
      load={getStoreReports}
    >
      {(report) => (
        <li key={report.id} className={ROW}>
          <div className={HEAD}>
            <span className="font-semibold text-foreground">
              {report.reason_label}
            </span>
            <StatusBadge status={report.status} label={report.status_label} />
          </div>
          <span className="text-[12px] text-muted-foreground">
            {[
              report.target.type_label,
              report.target.title ?? report.target.name,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {report.text && (
            <p className="leading-relaxed text-pretty text-foreground">
              {report.text}
            </p>
          )}
          <div className={HEAD}>
            <span className={META}>
              {report.reporter &&
                t("reportedBy", { name: report.reporter.name })}
            </span>
            <span className={META}>
              {format.dateTime(new Date(report.created_at), DATE)}
            </span>
          </div>
        </li>
      )}
    </LoadedSection>
  );
}

// A list with its own request, so a slow or refused one doesn't hold back the
// rest of the drawer
function LoadedSection<T>({
  title,
  empty,
  storeId,
  load,
  action,
  children,
}: {
  title: string;
  empty: string;
  storeId: number;
  // A Server Action: stable between renders
  load: (id: number) => Promise<ActionResult<StoreRecords<T>>>;
  children: (row: T) => ReactNode;
  // Under the list, once it has rows
  action?: ReactNode;
}) {
  const t = useTranslations("Stores.details");
  // null: loading
  const [result, setResult] = useState<ActionResult<StoreRecords<T>> | null>(
    null,
  );
  // Bumped by "Try again" to rerun the load
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const next = await load(storeId);
      if (!cancelled) setResult(next);
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [load, storeId, attempt]);

  return (
    <Section title={title}>
      {result === null ? (
        <Spinner aria-label={t("loading")} />
      ) : !result.ok ? (
        <div className="flex flex-wrap items-center gap-2">
          <Empty>{result.message || t("loadFailed")}</Empty>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setResult(null);
              setAttempt((n) => n + 1);
            }}
          >
            {t("retry")}
          </Button>
        </div>
      ) : result.data.data.length === 0 ? (
        <Empty>{empty}</Empty>
      ) : (
        <>
          <ul className={LIST}>{result.data.data.map(children)}</ul>
          {result.data.total > result.data.data.length && (
            <Empty>
              {t("showing", {
                shown: result.data.data.length,
                total: result.data.total,
              })}
            </Empty>
          )}
          {action}
        </>
      )}
    </Section>
  );
}
