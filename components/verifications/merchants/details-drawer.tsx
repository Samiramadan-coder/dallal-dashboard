"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  CheckIcon,
  FileQuestionIcon,
  MapPinIcon,
  PlayIcon,
  VideoIcon,
  XIcon,
} from "lucide-react";
import { useFormatter, useLocale, useNow, useTranslations } from "next-intl";

import { getStoreApplication } from "@/lib/actions/store-applications";
import { cn, regionName } from "@/lib/utils";
import type { Translated } from "@/types/categories";
import type { Locale } from "@/types/shared";
import type {
  StoreApplicationDetail,
  StoreApplicationRow,
} from "@/types/store-applications";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import {
  OpenRequest,
  ReviewFiles,
  ReviewHistory,
} from "../review/review-parts";
import WaitingTime from "../review/waiting-time";
import { useVerificationLabels } from "../use-verification-labels";
import { merchantDecisionsFor, type MerchantDecision } from "./decisions";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; detail: StoreApplicationDetail };

// "2027-09-30" is a calendar day: formatted in UTC so it doesn't shift
const DAY = {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
} as const;

const MOMENT = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
} as const;

// "gold" → "Gold", for slugs the API sends without a label
function humanize(value: string): string {
  const words = value.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// The footer's buttons, in reading order: ask for more, then decide
const FOOTER: {
  decision: MerchantDecision;
  icon: typeof CheckIcon;
  tone: "outline" | "destructive" | "primary";
}[] = [
  { decision: "start_review", icon: PlayIcon, tone: "primary" },
  { decision: "request_document", icon: FileQuestionIcon, tone: "outline" },
  { decision: "request_video_call", icon: VideoIcon, tone: "outline" },
  { decision: "reject", icon: XIcon, tone: "destructive" },
  { decision: "approve", icon: CheckIcon, tone: "primary" },
];

// One merchant application: the store, its licence and VAT, the map pin,
// the documents, the open request and what happened. Opened by the table;
// the row's data shows in the header at once, the rest loads on open
export default function MerchantApplicationDrawer({
  application,
  open,
  onOpenChange,
  canReview,
  categoryNames,
  onDecide,
}: {
  application: StoreApplicationRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // verifications.review: the footer's buttons
  canReview: boolean;
  categoryNames: Record<string, Translated>;
  onDecide: (
    decision: MerchantDecision,
    application: StoreApplicationDetail,
  ) => void;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Verifications.merchants");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again" to rerun the load
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await getStoreApplication(application.id);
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
  }, [application.id, attempt]);

  const detail = state.status === "ready" ? state.detail : undefined;
  const decisions =
    canReview && detail ? merchantDecisionsFor(detail.status) : [];

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={application.names[locale] || application.name}
      description={
        <span className="font-mono">
          #{application.id} · {application.user.name}
        </span>
      }
      headerActions={
        <StatusBadge
          status={detail?.status ?? application.status}
          label={detail?.status_label ?? application.status_label}
        />
      }
      status={state.status}
      onRetry={() => {
        setState({ status: "loading" });
        setAttempt((n) => n + 1);
      }}
      footer={
        detail &&
        decisions.length > 0 &&
        FOOTER.filter(({ decision }) => decisions.includes(decision)).map(
          ({ decision, icon: Icon, tone }) => (
            <Button
              key={decision}
              variant={tone === "primary" ? "default" : "outline"}
              className={cn(
                tone === "destructive" &&
                  "text-destructive hover:text-destructive",
                tone === "primary" &&
                  "bg-secondary text-primary-foreground hover:bg-secondary/90",
              )}
              onClick={() => onDecide(decision, detail)}
            >
              <Icon />
              {t(`${decision}.button`)}
            </Button>
          ),
        )
      }
    >
      {detail && (
        <Body detail={detail} row={application} categoryNames={categoryNames} />
      )}
    </DetailsDrawer>
  );
}

function Body({
  detail,
  row,
  categoryNames,
}: {
  detail: StoreApplicationDetail;
  // The list row: its country is already matched to the country list
  row: StoreApplicationRow;
  categoryNames: Record<string, Translated>;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const now = useNow();
  const t = useTranslations("Verifications.merchants.details");
  const { label } = useVerificationLabels();

  const empty = <span className="text-muted-foreground">—</span>;
  const expired =
    detail.licence_expires_at !== null &&
    new Date(detail.licence_expires_at).getTime() < now.getTime();
  const country = row.countryInfo;
  const pinned = detail.lat !== null && detail.lng !== null;
  // "gold" → "ذهب"; an activity added later shows as its slug
  const activity = (slug: string) =>
    t.has(`activities.${slug}` as never)
      ? t(`activities.${slug}` as never)
      : humanize(slug);

  return (
    <>
      {detail.request && (
        <Section title={t("openRequest")}>
          <OpenRequest request={detail.request} />
        </Section>
      )}

      {detail.reason && (
        <Section title={t("reason")}>
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground">
            {detail.reason}
          </p>
        </Section>
      )}

      <Section title={t("store")}>
        <DrawerDetails>
          <Detail label={t("nameAr")}>
            <span dir="rtl">{detail.names.ar ?? empty}</span>
          </Detail>
          <Detail label={t("nameEn")}>
            <span dir="ltr">{detail.names.en ?? empty}</span>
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
              regionName(detail.country, locale)
            )}
          </Detail>
          <Detail label={t("city")}>{detail.city?.name ?? empty}</Detail>

          {detail.description && (
            <Detail label={t("storeDescription")} className="col-span-2">
              <span className="text-pretty">{detail.description}</span>
            </Detail>
          )}

          <Detail label={t("categories")} className="col-span-2">
            {detail.categories.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {detail.categories.map((category) => (
                  <li
                    key={category}
                    className="rounded-md bg-muted px-2 py-0.5 text-[11px]"
                  >
                    {categoryNames[category]?.[locale] ?? humanize(category)}
                  </li>
                ))}
              </ul>
            ) : (
              empty
            )}
          </Detail>

          <Detail label={t("address")} className="col-span-2">
            <span className="flex flex-col gap-1">
              {detail.address ?? empty}
              {pinned && (
                <a
                  href={`https://www.google.com/maps?q=${detail.lat},${detail.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-fit items-center gap-1 text-[12px] text-secondary underline-offset-2 hover:underline"
                >
                  <MapPinIcon aria-hidden className="size-3.5" />
                  {t("openMap")}
                  <span
                    dir="ltr"
                    className="text-muted-foreground tabular-nums"
                  >
                    ({detail.lat!.toFixed(5)}, {detail.lng!.toFixed(5)})
                  </span>
                </a>
              )}
            </span>
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("licence")}>
        <DrawerDetails>
          <Detail label={t("licenceNumber")}>
            {detail.licence_number ? (
              <span dir="ltr" className="font-mono text-xs">
                {detail.licence_number}
              </span>
            ) : (
              empty
            )}
          </Detail>
          <Detail label={t("licenceExpires")}>
            {detail.licence_expires_at ? (
              <span className={cn(expired && "font-semibold text-destructive")}>
                {format.dateTime(new Date(detail.licence_expires_at), DAY)}
                {expired && ` · ${t("expired")}`}
              </span>
            ) : (
              empty
            )}
          </Detail>
          <Detail label={t("licenceAuthority")}>
            {detail.licence_authority ?? empty}
          </Detail>
          <Detail label={t("licenceActivities")}>
            {detail.licence_activities.length > 0
              ? detail.licence_activities.map(activity).join(" · ")
              : empty}
          </Detail>
          <Detail label={t("vat")}>
            {detail.vat_registered ? (
              detail.vat_number ? (
                <span dir="ltr" className="font-mono text-xs">
                  {detail.vat_number}
                </span>
              ) : (
                t("vatRegistered")
              )
            ) : (
              t("vatNotRegistered")
            )}
          </Detail>
          <Detail label={t("owner")}>
            {detail.is_owner ? t("isOwner") : t("notOwner")}
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("documents")}>
        {detail.documents_hidden ? (
          <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
            {t("documentsHidden")}
          </p>
        ) : detail.documents.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noDocuments")}</p>
        ) : (
          <ReviewFiles
            files={detail.documents}
            hrefFor={(file) =>
              `/api/store-applications/${detail.id}/files/${file.index}`
            }
          />
        )}
      </Section>

      <Section title={t("review")}>
        <DrawerDetails>
          <Detail label={t("applicant")}>
            <span className="flex flex-col">
              {detail.user.name}
              <span className="text-[11px] text-muted-foreground">
                #{detail.user.id} ·{" "}
                {label("accountLevel", detail.user.account_level)}
              </span>
            </span>
          </Detail>
          <Detail label={t("submitted")}>
            {format.dateTime(new Date(detail.created_at), MOMENT)}
          </Detail>
          {detail.waiting_hours !== null && (
            <Detail label={t("waiting")}>
              <WaitingTime hours={detail.waiting_hours} kind="merchant" />
            </Detail>
          )}
          <Detail label={t("reviewer")}>
            {detail.reviewed_by?.name ?? empty}
          </Detail>
          {detail.decided_at && (
            <Detail label={t("decided")}>
              {format.dateTime(new Date(detail.decided_at), MOMENT)}
            </Detail>
          )}
          {detail.store_id !== null && (
            <Detail label={t("createdStore")}>
              <span className="font-mono text-xs">#{detail.store_id}</span>
            </Detail>
          )}
        </DrawerDetails>
      </Section>

      {detail.history.length > 0 && (
        <Section title={t("timeline")}>
          <ReviewHistory entries={detail.history} />
        </Section>
      )}
    </>
  );
}
