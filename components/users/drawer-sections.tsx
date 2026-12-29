"use client";

import { ArrowRightIcon, ExternalLinkIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { DATE, DAY } from "@/lib/date-formats";
import type {
  CountryMove,
  MerchantFlags,
  UserVerification,
} from "@/types/users";
import { Button } from "@/components/ui/button";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerNote,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { useVerificationLabels } from "@/components/verifications/use-verification-labels";
import Dash from "@/components/reusable/dash";

// The user's latest identity check, linked to its review in /verifications
export function VerificationSummary({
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
            <Dash />
          )}
        </Detail>
        {verification.purpose && (
          <Detail label={t("purpose")}>
            {label("purpose", verification.purpose)}
          </Detail>
        )}
      </DrawerDetails>

      {verification.request && (
        <DrawerNote tone="muted">
          <span className="font-semibold">
            {verification.request.type_label}:
          </span>{" "}
          {verification.request.note}
        </DrawerNote>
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
export function CountryMoves({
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
export function SellingActivity({ flags }: { flags: MerchantFlags }) {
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
        <DrawerNote tone="secondary">
          {flags.merchant_required_at
            ? t("merchantRequiredOn", {
                date: format.dateTime(
                  new Date(flags.merchant_required_at),
                  DATE,
                ),
              })
            : t("merchantRequired")}
        </DrawerNote>
      )}
    </Section>
  );
}
