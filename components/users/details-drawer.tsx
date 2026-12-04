"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRightIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { getUser } from "@/lib/actions/users";
import type { Locale } from "@/types/shared";
import type { User, UserAuditEntry, UserDetail, UserRow } from "@/types/users";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useAuditLabels } from "@/components/audit-log/use-audit-labels";
import { SANCTION_ICONS } from "./sanction-dialog";
import { sanctionsFor, type Sanction } from "./sanctions";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; detail: UserDetail };

const DATE = { day: "numeric", month: "short", year: "numeric" } as const;
const MOMENT = { ...DATE, hour: "2-digit", minute: "2-digit" } as const;

// One user: account, current sanction, phones, sanction history and other
// admin activity. Opened by the table (row click or ⋯ menu); the row's data
// shows in the header at once, the rest loads on open
export default function UserDetailsDrawer({
  user,
  open,
  onOpenChange,
  canSanction,
  onSanction,
}: {
  user: UserRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // users.sanction: the footer's buttons
  canSanction: boolean;
  onSanction: (sanction: Sanction, user: User) => void;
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
  const sanctions =
    canSanction && detail ? sanctionsFor(detail.user.status) : [];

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
        sanctions.length > 0 &&
        sanctions.map((sanction) => {
          const Icon = SANCTION_ICONS[sanction];
          return (
            <Button
              key={sanction}
              variant="outline"
              className={
                sanction === "lift"
                  ? undefined
                  : "text-destructive hover:text-destructive"
              }
              onClick={() => onSanction(sanction, detail.user)}
            >
              <Icon />
              {t(`${sanction}.button`)}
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
