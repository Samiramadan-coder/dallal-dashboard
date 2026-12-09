"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRightIcon, ExternalLinkIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { getUser } from "@/lib/actions/users";
import type { Locale } from "@/types/shared";
import type {
  CountryMove,
  MerchantFlags,
  User,
  UserAuditEntry,
  UserDetail,
  UserRow,
  UserVerification,
} from "@/types/users";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useAuditLabels } from "@/components/audit-log/use-audit-labels";
import { useVerificationLabels } from "@/components/verifications/use-verification-labels";
import { USER_ACTION_ICONS } from "./user-action-dialog";
import { canConvert, sanctionsFor, type UserAction } from "./sanctions";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; detail: UserDetail };

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;
const MOMENT = { ...DATE, hour: "2-digit", minute: "2-digit" } as const;

// "2027-05-01" is a calendar day: formatted in UTC so it doesn't shift
const DAY = { ...DATE, timeZone: "UTC" } as const;

// One user: account, current sanction, verification, country moves,
// selling activity, phones, sanction history and other admin activity.
// Opened by the table (row click or ⋯ menu); the row's data shows in the
// header at once, the rest loads on open
export default function UserDetailsDrawer({
  user,
  open,
  onOpenChange,
  canSanction,
  canEdit,
  onAction,
}: {
  user: UserRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // users.sanction: Warn / Suspend / Ban / Lift
  canSanction: boolean;
  // users.edit: Convert to merchant
  canEdit: boolean;
  onAction: (action: UserAction, user: User) => void;
}) {
  const t = useTranslations("Users");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again" to rerun the load
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await getUser(user.id);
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
  }, [user.id, attempt]);

  const detail = state.status === "ready" ? state.detail : undefined;
  const current = detail?.user ?? user;
  // View as user first (anyone here may), then convert, then sanctions
  const actions: UserAction[] = detail
    ? [
        "viewAs",
        ...(canEdit && canConvert(detail.user, detail.flags)
          ? (["convert"] as const)
          : []),
        ...(canSanction ? sanctionsFor(detail.user.status) : []),
      ]
    : [];

  return (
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
        actions.map((action) => {
          const Icon = USER_ACTION_ICONS[action];
          const destructive = ["warn", "suspend", "ban"].includes(action);
          return (
            <Button
              key={action}
              variant="outline"
              className={
                destructive
                  ? "text-destructive hover:text-destructive"
                  : undefined
              }
              onClick={() => onAction(action, detail.user)}
            >
              <Icon />
              {t(`${action}.button`)}
            </Button>
          );
        })
      }
    >
      {detail && <Body detail={detail} row={user} />}
    </DetailsDrawer>
  );
}

function Body({
  detail,
  row,
}: {
  detail: UserDetail;
  // The list row: its country is already matched to the country list
  row: UserRow;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Users.details");
  const { user, phones, sanctions, audit } = detail;
  const verification = detail.verification ?? null;
  const countryMoves = detail.country_moves ?? [];
  const flags = detail.flags ?? null;

  const empty = <span className="text-muted-foreground">—</span>;
  const date = (value: string | null) =>
    value ? format.dateTime(new Date(value), DATE) : empty;

  const names = useMemo(
    () => ({
      language: new Intl.DisplayNames([locale], { type: "language" }),
      region: new Intl.DisplayNames([locale], { type: "region" }),
    }),
    [locale],
  );
  const displayName = (kind: "language" | "region", code: string | null) => {
    if (!code) return empty;
    try {
      return names[kind].of(code) ?? code;
    } catch {
      return code;
    }
  };

  // Sanctions are also in the audit trail: show only the rest there
  const sanctionIds = new Set(sanctions.map((entry) => entry.id));
  const activity = audit.filter((entry) => !sanctionIds.has(entry.id));

  const country = row.countryInfo;
  const sanctioned = user.status_reason || user.suspended_until;

  return (
    <>
      {sanctioned && (
        <Section title={t("currentSanction")}>
          <DrawerDetails>
            <Detail label={t("status")}>
              <StatusBadge status={user.status} label={user.status_label} />
            </Detail>
            {user.suspended_until && (
              <Detail label={t("suspendedUntil")}>
                {format.dateTime(new Date(user.suspended_until), MOMENT)}
              </Detail>
            )}
          </DrawerDetails>
          {user.status_reason && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
              {user.status_reason}
            </p>
          )}
        </Section>
      )}

      <Section title={t("account")}>
        <DrawerDetails>
          <Detail label={t("email")}>{user.email ?? empty}</Detail>
          <Detail label={t("phone")}>
            {user.phone ? (
              <span dir="ltr" className="tabular-nums">
                {user.phone}
              </span>
            ) : (
              empty
            )}
          </Detail>
          <Detail label={t("level")}>
            <span className="flex flex-col">
              {user.level_label}
              {user.public_name && (
                <span className="text-[11px] text-muted-foreground">
                  {t("publicName", { name: user.public_name })}
                </span>
              )}
            </span>
          </Detail>
          <Detail label={t("primaryCountry")}>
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
              displayName("region", user.primary_country)
            )}
          </Detail>
          <Detail label={t("browseCountry")}>
            {displayName("region", user.browse_country)}
          </Detail>
          <Detail label={t("city")}>{user.city ?? empty}</Detail>
          <Detail label={t("language")}>
            {displayName("language", user.locale)}
          </Detail>
          <Detail label={t("joined")}>{date(user.joined_at)}</Detail>
          <Detail label={t("lastLogin")}>
            {user.last_login_at
              ? format.dateTime(new Date(user.last_login_at), MOMENT)
              : empty}
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("verification")}>
        {verification ? (
          <VerificationSummary
            verification={verification}
            countryName={(code) => displayName("region", code)}
          />
        ) : (
          <p className="text-xs text-muted-foreground">
            {t("noVerification")}
          </p>
        )}
      </Section>

      {countryMoves.length > 0 && (
        <Section title={t("countryMoves")}>
          <CountryMoves
            moves={countryMoves}
            countryName={(code) => displayName("region", code)}
          />
        </Section>
      )}

      {flags && <SellingActivity flags={flags} />}

      <Section title={t("phones")}>
        {phones.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noPhones")}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {phones.map((phone) => (
              <li
                key={phone.e164}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[13px]"
              >
                <span className="flex items-center gap-2">
                  <span dir="ltr" className="tabular-nums">
                    {phone.e164}
                  </span>
                  {phone.is_primary && (
                    <StatusBadge status="active" label={t("primary")} />
                  )}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {phone.verified_at
                    ? t("verifiedOn", {
                        date: format.dateTime(
                          new Date(phone.verified_at),
                          DATE,
                        ),
                      })
                    : t("notVerified")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t("sanctions")}>
        {sanctions.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noSanctions")}</p>
        ) : (
          <Timeline entries={sanctions} />
        )}
      </Section>

      {activity.length > 0 && (
        <Section title={t("activity")}>
          <Timeline entries={activity} />
        </Section>
      )}
    </>
  );
}

// The user's latest identity check, linked to its review in /verifications
function VerificationSummary({
  verification,
  countryName,
}: {
  verification: UserVerification;
  countryName: (code: string | null) => React.ReactNode;
}) {
  const format = useFormatter();
  const t = useTranslations("Users.details");
  const { label } = useVerificationLabels();

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border px-3 py-2.5">
      <DrawerDetails>
        <Detail label={t("status")}>
          <StatusBadge
            status={verification.status}
            label={verification.status_label}
          />
        </Detail>
        <Detail label={t("idType")}>
          {label("idType", verification.id_type)}
        </Detail>
        <Detail label={t("idCountry")}>
          {countryName(verification.country)}
        </Detail>
        <Detail label={t("idExpires")}>
          {verification.id_expires_at ? (
            format.dateTime(new Date(verification.id_expires_at), DAY)
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </Detail>
        {verification.purpose && (
          <Detail label={t("purpose")}>
            {label("purpose", verification.purpose)}
          </Detail>
        )}
      </DrawerDetails>

      {verification.request && (
        <p className="rounded-lg bg-muted px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
          <span className="font-semibold">
            {verification.request.type_label}:
          </span>{" "}
          {verification.request.note}
        </p>
      )}

      <Button asChild variant="outline" size="sm" className="self-start">
        <Link href={`/verifications?id=${verification.id}`}>
          <ExternalLinkIcon />
          {t("openVerification")}
        </Link>
      </Button>
    </div>
  );
}

// Primary-country moves, newest first: from → to, when, and the
// country_move verification that decided it
function CountryMoves({
  moves,
  countryName,
}: {
  moves: CountryMove[];
  countryName: (code: string | null) => React.ReactNode;
}) {
  const format = useFormatter();
  const t = useTranslations("Users.details");

  return (
    <ol className="flex flex-col divide-y divide-border rounded-lg border border-border">
      {moves.map((move) => (
        <li
          key={move.verification_id}
          className="flex flex-col gap-1.5 px-3 py-2.5 text-[13px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              {move.from ? countryName(move.from) : t("noCountry")}
              <ArrowRightIcon
                aria-hidden
                className="size-3 text-muted-foreground rtl:rotate-180"
              />
              {countryName(move.to)}
            </span>
            <StatusBadge status={move.status} label={move.status_label} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span className="tabular-nums">
              {t(move.decided_at ? "movedOn" : "askedOn", {
                date: format.dateTime(
                  new Date(move.decided_at ?? move.at),
                  DATE,
                ),
              })}
            </span>
            <Link
              href={`/verifications?id=${move.verification_id}`}
              className="text-secondary underline-offset-2 hover:underline"
            >
              {t("basedOn", { id: move.verification_id })}
            </Link>
          </div>
        </li>
      ))}
    </ol>
  );
}

// Signs of a merchant selling as an individual (DH-136), and whether they
// were asked to open a store
function SellingActivity({ flags }: { flags: MerchantFlags }) {
  const format = useFormatter();
  const t = useTranslations("Users.details");

  return (
    <Section title={t("selling")}>
      <DrawerDetails>
        <Detail label={t("sellRequests30d")}>
          <span className="tabular-nums">{flags.sell_requests_30d}</span>
        </Detail>
        <Detail label={t("storeApplication")}>
          {flags.has_open_store_application ? t("open") : t("none")}
        </Detail>
      </DrawerDetails>
      {flags.merchant_required && (
        <p className="rounded-lg bg-secondary/10 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
          {flags.merchant_required_at
            ? t("merchantRequiredOn", {
                date: format.dateTime(
                  new Date(flags.merchant_required_at),
                  DATE,
                ),
              })
            : t("merchantRequired")}
        </p>
      )}
    </Section>
  );
}

// Newest first: what was done, by whom, when, why and the status change
function Timeline({ entries }: { entries: UserAuditEntry[] }) {
  const format = useFormatter();
  const t = useTranslations("Users.details");
  const { actionLabel } = useAuditLabels();

  return (
    <ol className="flex flex-col gap-3">
      {entries.map((entry) => {
        const changed =
          entry.before &&
          entry.after &&
          entry.before.status !== entry.after.status;
        return (
          <li
            key={entry.id}
            className="flex flex-col gap-1.5 rounded-lg border border-border px-3 py-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-foreground">
                {actionLabel(entry.action)}
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {format.dateTime(new Date(entry.at), MOMENT)}
              </span>
            </div>

            {changed && (
              <span className="flex items-center gap-1.5">
                <StatusBadge status={entry.before!.status} />
                <ArrowRightIcon
                  aria-hidden
                  className="size-3 text-muted-foreground rtl:rotate-180"
                />
                <StatusBadge status={entry.after!.status} />
                {entry.after!.suspended_until && (
                  <span className="text-[11px] text-muted-foreground">
                    {t("untilDate", {
                      date: format.dateTime(
                        new Date(entry.after!.suspended_until),
                        DATE,
                      ),
                    })}
                  </span>
                )}
              </span>
            )}

            {entry.reason && (
              <p className="text-[13px] leading-relaxed text-pretty text-foreground">
                {entry.reason}
              </p>
            )}

            <span className="text-[11px] text-muted-foreground">
              {t("by", { name: entry.admin?.name ?? t("system") })}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
