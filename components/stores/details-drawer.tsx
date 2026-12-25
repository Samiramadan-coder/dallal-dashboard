"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  CalendarPlusIcon,
  ExternalLinkIcon,
  ImageOffIcon,
  MapPinIcon,
  PencilIcon,
  StarIcon,
} from "lucide-react";
import { useFormatter, useLocale, useNow, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { extendStoreTrial, getStore } from "@/lib/actions/stores";
import type { Locale } from "@/types/shared";
import type {
  StoreBranch,
  StoreDetail,
  StoreRow,
  StoreSubscription,
} from "@/types/stores";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import AuditTimeline from "@/components/audit-log/timeline";
import ExtendTrialDialog from "@/components/subscriptions/extend-trial-dialog";
import { LatestListings, Reports, Reviews, Team } from "./drawer-sections";
import EditStoreDialog from "./edit-store-dialog";
import { STORE_ACTION_ICONS, type StoreAction } from "./store-action-dialog";

// A new branch waiting for its storefront photo to be checked. The API
// sends pending_review; pending is the older name
function isPendingBranch(status: string) {
  return status === "pending_review" || status === "pending";
}

// Unavailable / available for a store that is open or switched off; a
// suspended or closed store goes through suspend / unsuspend instead
export function availabilityAction(status: string): StoreAction | null {
  if (status === "active") return "unavailable";
  if (status === "unavailable") return "available";
  return null;
}

function ActionIconOf({ action }: { action: StoreAction }) {
  const Icon = STORE_ACTION_ICONS[action];
  return <Icon />;
}

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; detail: StoreDetail };

type Target = { id: number; name: string };

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;
// "2029-01-15" is a calendar day: formatted in UTC so it doesn't shift
const DAY = { ...DATE, timeZone: "UTC" } as const;

// One store: suspension, profile, owner, team, licence, subscription, trust,
// every branch (approve / reject for the pending ones), latest listings,
// reviews, reports and audit trail. Opened by the table; the row's data shows in the header at once, the rest loads on open
export default function StoreDetailsDrawer({
  store,
  open,
  onOpenChange,
  canSuspend,
  canEdit,
  canExtendTrial,
  canViewReports,
  startEditing = false,
  onAction,
}: {
  store: StoreRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // stores.suspend: Suspend / Unsuspend
  canSuspend: boolean;
  // stores.edit: public info, approve / reject branches, unavailable /
  // available
  canEdit: boolean;
  // subscriptions.edit: extend a free trial
  canExtendTrial: boolean;
  // reports.view: the reviews and reports sections
  canViewReports: boolean;
  // Opened from "Edit info" in the row menu
  startEditing?: boolean;
  onAction: (action: StoreAction, target: Target) => void;
}) {
  const t = useTranslations("Stores");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again" and after extending the trial to rerun the load
  const [attempt, setAttempt] = useState(0);
  const [extending, setExtending] = useState(false);
  const [editing, setEditing] = useState(startEditing);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await getStore(store.id);
      if (cancelled) return;
      setState(
        result.ok
          ? { status: "ready", detail: result.data }
          : { status: "error" },
      );
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [store.id, attempt]);

  const detail = state.status === "ready" ? state.detail : undefined;
  const current = detail ?? store;
  const action: StoreAction =
    current.status === "suspended" ? "unsuspend" : "suspend";
  const ActionIcon = STORE_ACTION_ICONS[action];
  const availability = canEdit ? availabilityAction(current.status) : null;

  return (
    <>
      {detail && canExtendTrial && (
        <ExtendTrialDialog
          name={detail.name}
          open={extending}
          onOpenChange={setExtending}
          run={(days, reason) => extendStoreTrial(detail.id, days, reason)}
          onDone={() => setAttempt((n) => n + 1)}
        />
      )}
      {detail && canEdit && editing && (
        <EditStoreDialog
          detail={detail}
          onOpenChange={setEditing}
          onDone={() => setAttempt((n) => n + 1)}
        />
      )}
      <DetailsDrawer
        size="lg"
        trigger={null}
        open={open}
        onOpenChange={onOpenChange}
        title={current.name}
        description={<span className="font-mono">#{current.id}</span>}
        headerActions={
          <StatusBadge status={current.status} label={current.status_label} />
        }
        status={state.status}
        onRetry={() => {
          setState({ status: "loading" });
          setAttempt((n) => n + 1);
        }}
        footer={
          detail &&
          (canSuspend || canEdit) && (
            <>
              {canEdit && (
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <PencilIcon />
                  {t("edit.button")}
                </Button>
              )}
              {availability && (
                <Button
                  variant="outline"
                  onClick={() => onAction(availability, detail)}
                >
                  <ActionIconOf action={availability} />
                  {t(`${availability}.button`)}
                </Button>
              )}
              {canSuspend && (
                <Button
                  variant="outline"
                  className={
                    action === "suspend"
                      ? "text-destructive hover:text-destructive"
                      : undefined
                  }
                  onClick={() => onAction(action, detail)}
                >
                  <ActionIcon />
                  {t(`${action}.button`)}
                </Button>
              )}
            </>
          )
        }
      >
        {detail && (
          <Body
            detail={detail}
            row={store}
            canEdit={canEdit}
            canExtendTrial={canExtendTrial}
            canViewReports={canViewReports}
            onAction={onAction}
            onExtendTrial={() => setExtending(true)}
          />
        )}
      </DetailsDrawer>
    </>
  );
}

function Body({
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
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const now = useNow();
  const t = useTranslations("Stores.details");
  const tExtend = useTranslations("Subscriptions.actions.extendTrial");

  const empty = <span className="text-muted-foreground">—</span>;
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
                    { day: "numeric", month: "short", year: "numeric" },
                  ),
                })}
              </span>
            )}
          </div>
        </Section>
      )}

      {detail.status === "suspended" && (
        <Section title={t("suspension")}>
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            {detail.suspended_reason || t("noReason")}
          </p>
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
            {country ? (
              <span className="flex items-center gap-1.5">
                <Image
                  src={country.flag}
                  alt=""
                  width={20}
                  height={14}
                  className="h-3.5 w-5 rounded-xs object-cover"
                />
                {country.name[locale]}
              </span>
            ) : (
              detail.country
            )}
          </Detail>
          <Detail label={t("city")}>{detail.city?.name ?? empty}</Detail>
          <Detail label={t("verified")}>
            {detail.verified ? t("yes") : t("no")}
          </Detail>
          <Detail label={t("available")}>
            {detail.available ? t("yes") : <StatusBadge status="unavailable" />}
          </Detail>
          <Detail label={t("founded")}>{detail.founded_year ?? empty}</Detail>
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
              <Detail label={t("email")}>{detail.owner.email ?? empty}</Detail>
            </DrawerDetails>
            <Button asChild variant="outline" size="sm" className="self-start">
              <Link href={`/users?q=${detail.owner.id}`}>
                <ExternalLinkIcon />
                {t("openOwner")}
              </Link>
            </Button>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{t("noOwner")}</p>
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
              empty
            )}
          </Detail>
          <Detail label={t("licenceAuthority")}>
            {detail.licence?.authority ?? empty}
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
              empty
            )}
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("subscription")}>
        {detail.subscription ? (
          <>
            <Subscription subscription={detail.subscription} />
            {canExtendTrial && detail.subscription.status === "trialing" && (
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
          <p className="text-xs text-muted-foreground">{t("noSubscription")}</p>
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
            {detail.trust.response_rate !== null
              ? format.number(detail.trust.response_rate / 100, {
                  style: "percent",
                })
              : empty}
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("branches")}>
        {branches.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noBranches")}</p>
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
          <p className="text-xs text-muted-foreground">{t("noAudit")}</p>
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
    value ? (
      format.dateTime(new Date(value), DATE)
    ) : (
      <span className="text-muted-foreground">—</span>
    );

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

// A branch: where it is, its storefront photo and, while pending,
// approve / reject
function Branch({
  branch,
  storeName,
  canEdit,
  onAction,
}: {
  branch: StoreBranch;
  storeName: string;
  canEdit: boolean;
  onAction: (action: StoreAction, target: Target) => void;
}) {
  const t = useTranslations("Stores");
  // A branch the store didn't name goes by its city: "فرع دبي"
  const name =
    branch.name ||
    (branch.city
      ? t("details.branchIn", { city: branch.city.name })
      : storeName);
  const pending = isPendingBranch(branch.status);

  return (
    <li className="flex gap-3 rounded-lg border border-border p-3">
      {branch.exterior_photo_url ? (
        <a
          href={branch.exterior_photo_url}
          target="_blank"
          rel="noreferrer"
          title={t("details.openPhoto")}
          className="block size-20 shrink-0 overflow-hidden rounded-md border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- storefront photos may come from any storage host */}
          <img
            src={branch.exterior_photo_url}
            alt={t("details.exteriorPhoto")}
            className="size-full object-cover"
          />
        </a>
      ) : (
        <span
          title={t("details.noPhoto")}
          className="flex size-20 shrink-0 items-center justify-center rounded-md border border-dashed border-border text-muted-foreground"
        >
          <ImageOffIcon aria-hidden className="size-4" />
        </span>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
            {name}
            {branch.is_main && (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {t("details.main")}
              </span>
            )}
          </span>
          <StatusBadge status={branch.status} label={branch.status_label} />
        </div>

        <span className="text-[12px] text-muted-foreground">
          {[branch.city?.name, branch.address].filter(Boolean).join(" · ") ||
            "—"}
        </span>

        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          {branch.phone && (
            <span dir="ltr" className="text-muted-foreground tabular-nums">
              {branch.phone}
            </span>
          )}
          {branch.lat !== null && branch.lng !== null && (
            <a
              href={`https://www.google.com/maps?q=${branch.lat},${branch.lng}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-secondary underline-offset-2 hover:underline"
            >
              <MapPinIcon aria-hidden className="size-3" />
              {t("details.map")}
            </a>
          )}
        </span>

        {branch.status === "rejected" && branch.reason && (
          <p className="rounded-md bg-destructive/10 px-2 py-1.5 text-[12px] text-pretty text-foreground">
            {branch.reason}
          </p>
        )}

        {pending && canEdit && (
          <div className="flex gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onAction("approve", { id: branch.id, name })}
            >
              <STORE_ACTION_ICONS.approve />
              {t("approve.button")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => onAction("reject", { id: branch.id, name })}
            >
              <STORE_ACTION_ICONS.reject />
              {t("reject.button")}
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}
