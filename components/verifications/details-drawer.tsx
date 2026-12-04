"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  CheckIcon,
  ExternalLinkIcon,
  FileQuestionIcon,
  ShieldOffIcon,
  VideoIcon,
  XIcon,
} from "lucide-react";
import { useFormatter, useLocale, useNow, useTranslations } from "next-intl";

import { getVerification } from "@/lib/actions/verifications";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types/shared";
import type {
  VerificationDetail,
  VerificationRow,
} from "@/types/verifications";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { decisionsFor, type Decision } from "./decisions";
import {
  OpenRequest,
  ReviewFiles,
  ReviewHistory,
} from "./review/review-parts";
import WaitingTime from "./review/waiting-time";
import { useVerificationLabels } from "./use-verification-labels";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; detail: VerificationDetail };

// Flags that point at one score, so that score shows as failed
const SCORE_FLAGS = {
  liveness: "liveness_failed",
  face_match: "face_mismatch",
} as const;

// "2002-12-01" is a calendar day: formatted in UTC so it doesn't shift
const DAY = {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
} as const;

// Full years between a YYYY-MM-DD birthday and now
function ageOn(birthday: string, now: Date): number {
  const [year, month, day] = birthday.split("-").map(Number);
  let age = now.getUTCFullYear() - year;
  const beforeBirthday =
    now.getUTCMonth() + 1 < month ||
    (now.getUTCMonth() + 1 === month && now.getUTCDate() < day);
  if (beforeBirthday) age -= 1;
  return age;
}

// One verification: who, the ID's data, the provider's checks, the document
// images and the decision. Opened by the table (row click or ⋯ menu); the
// row's data shows in the header at once, the rest loads on open
export default function VerificationDetailsDrawer({
  verification,
  open,
  onOpenChange,
  canReview,
  onDecide,
}: {
  verification: VerificationRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // verifications.review: the footer's decision buttons
  canReview: boolean;
  onDecide: (decision: Decision, verification: VerificationDetail) => void;
}) {
  const t = useTranslations("Verifications.details");
  const tDecisions = useTranslations("Verifications");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again" to rerun the load
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await getVerification(verification.id);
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
  }, [verification.id, attempt]);

  const detail = state.status === "ready" ? state.detail : undefined;
  const decisions =
    canReview && detail ? decisionsFor(detail.status) : ([] as Decision[]);

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={verification.user.name}
      description={
        <span className="font-mono">
          #{verification.id} · {t("user")} #{verification.user.id}
        </span>
      }
      headerActions={
        <StatusBadge
          status={detail?.status ?? verification.status}
          label={detail?.status_label ?? verification.status_label}
        />
      }
      status={state.status}
      onRetry={() => {
        setState({ status: "loading" });
        setAttempt((n) => n + 1);
      }}
      footer={
        detail &&
        decisions.length > 0 && (
          <>
            {decisions.includes("request_document") && (
              <Button
                variant="outline"
                onClick={() => onDecide("request_document", detail)}
              >
                <FileQuestionIcon />
                {tDecisions("request_document.button")}
              </Button>
            )}
            {decisions.includes("request_video_call") && (
              <Button
                variant="outline"
                onClick={() => onDecide("request_video_call", detail)}
              >
                <VideoIcon />
                {tDecisions("request_video_call.button")}
              </Button>
            )}
            {decisions.includes("reject") && (
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => onDecide("reject", detail)}
              >
                <XIcon />
                {tDecisions("reject.button")}
              </Button>
            )}
            {decisions.includes("revoke") && (
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={() => onDecide("revoke", detail)}
              >
                <ShieldOffIcon />
                {tDecisions("revoke.button")}
              </Button>
            )}
            {decisions.includes("approve") && (
              <Button
                className="bg-secondary text-primary-foreground hover:bg-secondary/90"
                onClick={() => onDecide("approve", detail)}
              >
                <CheckIcon />
                {tDecisions("approve.button")}
              </Button>
            )}
          </>
        )
      }
    >
      {detail && <Body detail={detail} row={verification} />}
    </DetailsDrawer>
  );
}

function Body({
  detail,
  row,
}: {
  detail: VerificationDetail;
  // The list row: its country is already matched to the country list
  row: VerificationRow;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const now = useNow();
  const t = useTranslations("Verifications.details");
  const tList = useTranslations("Verifications");
  const { label } = useVerificationLabels();

  const empty = <span className="text-muted-foreground">—</span>;
  const day = (value: string | null) =>
    value ? format.dateTime(new Date(value), DAY) : empty;
  const moment = (value: string) =>
    format.dateTime(new Date(value), {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const age = detail.date_of_birth
    ? ageOn(detail.date_of_birth, now)
    : undefined;
  const expired =
    detail.id_expires_at !== null &&
    new Date(detail.id_expires_at).getTime() < now.getTime();
  const fullName = [detail.first_name, detail.last_name]
    .filter(Boolean)
    .join(" ");
  const country = row.countryInfo;

  return (
    <>
      {detail.request && (
        <Section title={t("openRequest")}>
          <OpenRequest request={detail.request} />
        </Section>
      )}

      {/* Read from the ID by the provider */}
      <Section title={t("identity")}>
        <DrawerDetails>
          <Detail label={t("nameOnId")}>{fullName || empty}</Detail>

          <Detail label={t("dateOfBirth")}>
            {detail.date_of_birth ? (
              <span className="flex flex-wrap items-baseline gap-x-1.5">
                {day(detail.date_of_birth)}
                {age !== undefined && (
                  <span
                    className={cn(
                      "text-[11px]",
                      age < 18
                        ? "font-semibold text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {t("age", { age })}
                  </span>
                )}
              </span>
            ) : (
              empty
            )}
          </Detail>

          <Detail label={t("idType")}>{label("idType", detail.id_type)}</Detail>

          <Detail label={t("idNumber")}>
            {detail.id_number ? (
              <span dir="ltr" className="font-mono text-xs">
                {detail.id_number}
              </span>
            ) : (
              empty
            )}
          </Detail>

          <Detail label={t("idExpires")}>
            {detail.id_expires_at ? (
              <span className={cn(expired && "font-semibold text-destructive")}>
                {day(detail.id_expires_at)}
                {expired && ` · ${t("expired")}`}
              </span>
            ) : (
              empty
            )}
          </Detail>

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

          <Detail label={t("purpose")}>
            {label("purpose", detail.purpose)}
          </Detail>

          <Detail label={t("accountLevel")}>
            <span className="flex flex-col">
              {label("accountLevel", detail.user.account_level)}
              {detail.user.public_name && (
                <span className="text-[11px] text-muted-foreground">
                  {t("publicName", { name: detail.user.public_name })}
                </span>
              )}
            </span>
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("checks")}>
        {detail.scores ? (
          <DrawerDetails>
            {(["liveness", "face_match"] as const).map((key) => {
              const score = detail.scores![key];
              if (score === undefined || score === null) return null;
              const failed = detail.flags.includes(SCORE_FLAGS[key]);
              return (
                <Detail key={key} label={t(`scores.${key}`)}>
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        failed ? "text-destructive" : "text-secondary",
                      )}
                    >
                      {format.number(score, {
                        style: "percent",
                        maximumFractionDigits: 0,
                      })}
                    </span>
                    <span
                      aria-hidden
                      className="h-1.5 max-w-24 flex-1 overflow-hidden rounded-full bg-muted"
                    >
                      <span
                        className={cn(
                          "block h-full rounded-full",
                          failed ? "bg-destructive" : "bg-secondary",
                        )}
                        style={{ width: `${Math.round(score * 100)}%` }}
                      />
                    </span>
                  </span>
                </Detail>
              );
            })}
          </DrawerDetails>
        ) : (
          <p className="text-xs text-muted-foreground">{t("noScores")}</p>
        )}

        {detail.flags.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {detail.flags.map((flag) => (
              <li
                key={flag}
                className="rounded-md bg-destructive/10 px-2 py-0.5 text-[11px] text-destructive"
              >
                {label("flag", flag)}
              </li>
            ))}
          </ul>
        ) : (
          detail.scores && (
            <p className="text-xs text-muted-foreground">{t("noFlags")}</p>
          )
        )}
      </Section>

      <Section title={t("documents")}>
        {detail.documents_hidden ? (
          <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
            {t("documentsHidden")}
          </p>
        ) : !detail.documents ||
          Object.values(detail.documents).every((url) => !url) ? (
          <p className="text-xs text-muted-foreground">{t("noDocuments")}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {(["front", "back", "selfie"] as const).map((side) => {
              const url = detail.documents![side];
              return (
                <li key={side} className="flex flex-col gap-1.5">
                  <span className="text-[11px] text-muted-foreground">
                    {t(`document.${side}`)}
                  </span>
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      title={t("openDocument")}
                      className="group relative block aspect-4/3 overflow-hidden rounded-lg border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- ID images: not sent through (and cached by) the image optimizer */}
                      <img
                        src={url}
                        alt={t(`document.${side}`)}
                        className="size-full object-cover transition-transform group-hover:scale-105"
                      />
                      <ExternalLinkIcon
                        aria-hidden
                        className="absolute inset-e-1.5 top-1.5 size-5 rounded bg-card/80 p-1 text-foreground opacity-0 transition-opacity group-hover:opacity-100"
                      />
                    </a>
                  ) : (
                    <span className="flex aspect-4/3 items-center justify-center rounded-lg border border-dashed border-border text-[11px] text-muted-foreground">
                      {t("missing")}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {/* Files sent on request; hidden like the ID images */}
      {!detail.documents_hidden &&
        detail.extra_documents &&
        detail.extra_documents.length > 0 && (
          <Section title={t("extraDocuments")}>
            <ReviewFiles
              files={detail.extra_documents}
              hrefFor={(file) =>
                `/api/verifications/${detail.id}/files/${file.index}`
              }
            />
          </Section>
        )}

      <Section title={t("history")}>
        <DrawerDetails>
          <Detail label={t("submitted")}>{moment(detail.created_at)}</Detail>

          {detail.waiting_hours !== null && (
            <Detail label={t("waiting")}>
              <WaitingTime hours={detail.waiting_hours} kind="individual" />
            </Detail>
          )}

          {detail.decided_at && (
            <>
              <Detail label={t("decided")}>{moment(detail.decided_at)}</Detail>
              <Detail label={t("decidedBy")}>
                {detail.decided_by?.name ?? tList("automatic")}
              </Detail>
            </>
          )}

          <Detail label={t("provider")}>
            <span className="font-mono text-xs">{detail.provider}</span>
          </Detail>
        </DrawerDetails>

        {detail.reason && (
          <p className="rounded-lg bg-primary/12 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            {detail.reason}
          </p>
        )}
      </Section>

      {/* DH-132: what was asked of the user and what they sent back */}
      {detail.history && detail.history.length > 0 && (
        <Section title={t("timeline")}>
          <ReviewHistory entries={detail.history} />
        </Section>
      )}
    </>
  );
}
