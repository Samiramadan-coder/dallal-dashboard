"use client";

import { useMemo } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { DATE, MOMENT } from "@/lib/date-formats";
import type { Locale } from "@/types/shared";
import type { UserDetail, UserRow } from "@/types/users";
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
import DateText from "@/components/reusable/date-text";
import {
  VerificationSummary,
  CountryMoves,
  SellingActivity,
} from "./drawer-sections";

export default function DrawerBody({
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

  const names = useMemo(
    () => ({
      language: new Intl.DisplayNames([locale], { type: "language" }),
      region: new Intl.DisplayNames([locale], { type: "region" }),
    }),
    [locale],
  );
  const displayName = (kind: "language" | "region", code: string | null) => {
    if (!code) return <Dash />;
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
            <DrawerNote tone="destructive">{user.status_reason}</DrawerNote>
          )}
        </Section>
      )}

      <Section title={t("account")}>
        <DrawerDetails>
          <Detail label={t("email")}>{user.email ?? <Dash />}</Detail>
          <Detail label={t("phone")}>
            {user.phone ? (
              <span dir="ltr" className="tabular-nums">
                {user.phone}
              </span>
            ) : (
              <Dash />
            )}
          </Detail>
          <Detail label={t("level")}>
            <span className="flex flex-col">
              {user.level_label ?? <Dash />}
              {user.public_name && (
                <span className="text-[11px] text-muted-foreground">
                  {t("publicName", { name: user.public_name })}
                </span>
              )}
            </span>
          </Detail>
          <Detail label={t("primaryCountry")}>
            {country ? (
              <CountryLabel country={country} />
            ) : (
              displayName("region", user.primary_country)
            )}
          </Detail>
          <Detail label={t("browseCountry")}>
            {displayName("region", user.browse_country)}
          </Detail>
          <Detail label={t("city")}>{user.city?.name ?? <Dash />}</Detail>
          <Detail label={t("language")}>
            {displayName("language", user.locale)}
          </Detail>
          <Detail label={t("joined")}>
            <DateText value={user.joined_at} options={DATE} />
          </Detail>
          <Detail label={t("lastLogin")}>
            {user.last_login_at ? (
              format.dateTime(new Date(user.last_login_at), MOMENT)
            ) : (
              <Dash />
            )}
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
          <DrawerHint>{t("noVerification")}</DrawerHint>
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
          <DrawerHint>{t("noPhones")}</DrawerHint>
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
          <DrawerHint>{t("noSanctions")}</DrawerHint>
        ) : (
          <AuditTimeline entries={sanctions} />
        )}
      </Section>

      {activity.length > 0 && (
        <Section title={t("activity")}>
          <AuditTimeline entries={activity} />
        </Section>
      )}
    </>
  );
}
