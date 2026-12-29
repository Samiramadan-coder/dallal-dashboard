"use client";

import { CalendarPlusIcon, ExternalLinkIcon, StarIcon } from "lucide-react";
import Image from "next/image";
import { useFormatter, useNow, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { DATE, DAY } from "@/lib/date-formats";
import type { StoreDetail, StoreRow, StoreSubscription } from "@/types/stores";
import { Button } from "@/components/ui/button";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerHint,
  DrawerNote,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import AuditTimeline from "@/components/audit-log/timeline";
import Dash from "@/components/reusable/dash";
import CountryLabel from "@/components/reusable/country-label";
import { LatestListings, Reports, Reviews, Team } from "./drawer-sections";
import type { StoreAction } from "./store-action-dialog";
import type { Target } from "./details-drawer";
import { isPendingBranch, Branch } from "./drawer-branches";

export default function DrawerBody({
  detail,
  row,
  canEdit,
  canExtendTrial,
  canViewReports,
  onAction,
  onExtendTrial,
}: {
  detail: StoreDetail;
  // The list row: its country is already matched to the country list
  row: StoreRow;
  canEdit: boolean;
  canExtendTrial: boolean;
  canViewReports: boolean;
  onAction: (action: StoreAction, target: Target) => void;
  onExtendTrial: () => void;
}) {
  const format = useFormatter();
  const now = useNow();
  const t = useTranslations("Stores.details");
  const tExtend = useTranslations("Subscriptions.actions.extendTrial");

  const country = row.countryInfo;

  // Pending first: those are what the admin is here for
  const branches = [...(detail.all_branches ?? detail.branches ?? [])].sort(
    (a, b) =>
      Number(isPendingBranch(b.status)) - Number(isPendingBranch(a.status)) ||
      Number(b.is_main) - Number(a.is_main),
  );

  const licenceExpired =
    detail.licence_expires_at !== null &&
    new Date(detail.licence_expires_at) < now;

  return (
    <>
      {detail.owner_sanction && (
        <Section title={t("ownerSanction.title")}>
          <div className="flex flex-col gap-1 rounded-lg bg-destructive/10 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            <span className="font-semibold">
              {detail.owner_sanction.note || detail.owner_sanction.status_label}
            </span>
            {detail.owner_sanction.reason && (
              <span>{detail.owner_sanction.reason}</span>
            )}
            {detail.owner_sanction.until && (
              <span className="text-[12px] text-muted-foreground">
                {t("ownerSanction.until", {
                  date: format.dateTime(
                    new Date(detail.owner_sanction.until),
                    DATE,
                  ),
                })}
              </span>
            )}
          </div>
        </Section>
      )}

      {detail.status === "suspended" && (
        <Section title={t("suspension")}>
          <DrawerNote tone="destructive">
            {detail.suspended_reason || t("noReason")}
          </DrawerNote>
        </Section>
      )}

      <Section title={t("profile")}>
        <div className="flex items-center gap-3">
          {detail.logo_url ? (
            <Image
              src={detail.logo_url}
              alt=""
              width={48}
              height={48}
              className="size-12 rounded-lg border border-border object-cover"
              unoptimized
            />
          ) : null}
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground">
              {detail.names.ar}
            </span>
            <span className="text-[13px] text-muted-foreground" dir="ltr">
              {detail.names.en}
            </span>
          </span>
        </div>
        <DrawerDetails>
          <Detail label={t("country")}>
            {country ? <CountryLabel country={country} /> : detail.country}
          </Detail>
          <Detail label={t("city")}>{detail.city?.name ?? <Dash />}</Detail>
          <Detail label={t("verified")}>
            {detail.verified ? t("yes") : t("no")}
          </Detail>
          <Detail label={t("available")}>
            {detail.available ? t("yes") : <StatusBadge status="unavailable" />}
          </Detail>
          <Detail label={t("founded")}>
            {detail.founded_year ?? <Dash />}
          </Detail>
          <Detail label={t("joined")}>
            {format.dateTime(new Date(detail.joined_at), DATE)}
          </Detail>
        </DrawerDetails>
        {detail.description && (
          <p className="text-[13px] leading-relaxed text-pretty text-foreground">
            {detail.description}
          </p>
        )}
        {detail.url && (
          <Button asChild variant="outline" size="sm" className="self-start">
            <a href={detail.url} target="_blank" rel="noreferrer">
              <ExternalLinkIcon />
              {t("openPage")}
            </a>
          </Button>
        )}
      </Section>

      <Section title={t("owner")}>
        {detail.owner ? (
          <>
            <DrawerDetails>
              <Detail label={t("ownerName")}>{detail.owner.name}</Detail>
              <Detail label={t("email")}>
                {detail.owner.email ?? <Dash />}
              </Detail>
            </DrawerDetails>
            <Button asChild variant="outline" size="sm" className="self-start">
              <Link href={`/users?q=${detail.owner.id}`}>
                <ExternalLinkIcon />
                {t("openOwner")}
              </Link>
            </Button>
          </>
        ) : (
          <DrawerHint>{t("noOwner")}</DrawerHint>
        )}
      </Section>

      <Team members={detail.team ?? []} />

      <Section title={t("licence")}>
        <DrawerDetails>
          <Detail label={t("licenceNumber")}>
            {detail.licence?.number ? (
              <span dir="ltr" className="font-mono">
                {detail.licence.number}
              </span>
            ) : (
              <Dash />
            )}
          </Detail>
          <Detail label={t("licenceAuthority")}>
            {detail.licence?.authority ?? <Dash />}
          </Detail>
          <Detail label={t("licenceExpires")}>
            {detail.licence_expires_at ? (
              <span className="flex items-center gap-1.5">
                {format.dateTime(new Date(detail.licence_expires_at), DAY)}
                {licenceExpired && (
                  <StatusBadge status="rejected" label={t("expired")} />
                )}
              </span>
            ) : (
              <Dash />
            )}
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("subscription")}>
        {detail.subscription ? (
          <>
            <Subscription subscription={detail.subscription} />
            {/* A paused trial too: its days then count from today */}
            {canExtendTrial &&
              ["trialing", "paused"].includes(detail.subscription.status) && (
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                onClick={onExtendTrial}
              >
                <CalendarPlusIcon />
                {tExtend("button")}
              </Button>
            )}
          </>
        ) : (
          <DrawerHint>{t("noSubscription")}</DrawerHint>
        )}
      </Section>

      <Section title={t("trust")}>
        <DrawerDetails>
          <Detail label={t("rating")}>
            {detail.reviews.average !== null ? (
              <span className="flex items-center gap-1 tabular-nums">
                <StarIcon
                  aria-hidden
                  className="size-3.5 fill-primary text-primary"
                />
                {format.number(detail.reviews.average, {
                  maximumFractionDigits: 1,
                })}
                <span className="text-[11px] text-muted-foreground">
                  {t("reviewsCount", { count: detail.reviews.count })}
                </span>
              </span>
            ) : (
              <span className="text-muted-foreground">{t("noReviews")}</span>
            )}
          </Detail>
          <Detail label={t("followers")}>
            <span className="tabular-nums">
              {format.number(detail.trust.followers_count)}
            </span>
          </Detail>
          <Detail label={t("sold")}>
            <span className="tabular-nums">
              {format.number(detail.trust.sold_count)}
            </span>
          </Detail>
          <Detail label={t("responseRate")}>
            {detail.trust.response_rate !== null ? (
              format.number(detail.trust.response_rate / 100, {
                style: "percent",
              })
            ) : (
              <Dash />
            )}
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("branches")}>
        {branches.length === 0 ? (
          <DrawerHint>{t("noBranches")}</DrawerHint>
        ) : (
          <ul className="flex flex-col gap-3">
            {branches.map((branch) => (
              <Branch
                key={branch.id}
                branch={branch}
                storeName={detail.name}
                canEdit={canEdit}
                onAction={onAction}
              />
            ))}
          </ul>
        )}
      </Section>

      <LatestListings listings={detail.latest_listings ?? []} />

      {canViewReports && (
        <>
          <Reviews storeId={detail.id} />
          <Reports storeId={detail.id} />
        </>
      )}

      <Section title={t("audit")}>
        {detail.audit?.length ? (
          <AuditTimeline
            entries={detail.audit.map((entry) => ({
              ...entry,
              at: entry.created_at,
            }))}
          />
        ) : (
          <DrawerHint>{t("noAudit")}</DrawerHint>
        )}
      </Section>
    </>
  );
}

function Subscription({ subscription }: { subscription: StoreSubscription }) {
  const format = useFormatter();
  const t = useTranslations("Stores.details");
  const tCycles = useTranslations("Subscriptions.cycles");

  const date = (value: string | null) =>
    value ? format.dateTime(new Date(value), DATE) : <Dash />;

  const trialing = subscription.status === "trialing";

  return (
    <DrawerDetails>
      <Detail label={t("plan")}>
        <span className="flex flex-col">
          {subscription.plan_name}
          {subscription.cycle && (
            <span className="text-[11px] text-muted-foreground">
              {subscription.cycle === "monthly" ||
              subscription.cycle === "yearly"
                ? tCycles(subscription.cycle)
                : subscription.cycle}
            </span>
          )}
        </span>
      </Detail>
      <Detail label={t("planStatus")}>
        <StatusBadge
          status={subscription.status}
          label={subscription.status_label}
        />
      </Detail>
      <Detail label={trialing ? t("trialEnds") : t("periodEnds")}>
        {date(
          trialing
            ? subscription.trial_ends_at
            : subscription.current_period_end,
        )}
      </Detail>
      {subscription.grace_ends_at && (
        <Detail label={t("graceEnds")}>
          {date(subscription.grace_ends_at)}
        </Detail>
      )}
      {subscription.cancel_at_period_end && (
        <Detail label={t("renewal")}>{t("cancelsAtPeriodEnd")}</Detail>
      )}
      {subscription.next_plan && (
        <Detail label={t("nextPlan")}>{subscription.next_plan}</Detail>
      )}
    </DrawerDetails>
  );
}
