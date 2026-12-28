"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  ExternalLinkIcon,
  GavelIcon,
  MessagesSquareIcon,
  UserCheckIcon,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { getReport } from "@/lib/actions/reports";
import type { Report, ReportRow } from "@/types/reports";
import type { Locale } from "@/types/shared";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { USER_ACTION_ICONS } from "@/components/users/user-action-dialog";
import { reportSanctionsFor, type ReportSanction } from "./sanctions";
import {
  ConfirmedCount,
  isResolved,
  ReportStatusBadge,
  targetText,
} from "./cells";

type State =
  | { status: "loading" }
  | { status: "ready"; detail: Report }
  | { status: "error" };

const DATE_TIME = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
} as const;

// Loaded on open (GET /reports/{id}); the row fills the header meanwhile.
// Assign / Resolve until it's resolved
export default function ReportDetailsDrawer({
  item,
  version,
  open,
  onOpenChange,
  canHandle,
  canSanction,
  canOpenChat,
  onAssign,
  onResolve,
  onSanction,
}: {
  item: ReportRow;
  // A change reloads the report
  version: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // reports.handle
  canHandle: boolean;
  // users.sanction
  canSanction: boolean;
  // conversations.view: a reported message links to its chat
  canOpenChat: boolean;
  onAssign: (report: Report) => void;
  onResolve: (report: Report) => void;
  onSanction: (action: ReportSanction, report: Report) => void;
}) {
  const t = useTranslations("Reports");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again"
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getReport(item.id).then((result) => {
      if (cancelled) return;
      setState(
        result.ok
          ? { status: "ready", detail: result.data }
          : { status: "error" },
      );
    });

    return () => {
      cancelled = true;
    };
  }, [item.id, version, attempt]);

  const current: ReportRow | undefined =
    state.status === "ready" ? { ...item, ...state.detail } : undefined;
  const shown = current ?? item;

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={shown.reason_label}
      description={
        <span>
          <span className="font-mono">#{shown.id}</span> ·{" "}
          {shown.target.type_label}
        </span>
      }
      headerActions={<ReportStatusBadge report={shown} />}
      status={state.status}
      onRetry={() => {
        setState({ status: "loading" });
        setAttempt((n) => n + 1);
      }}
      footer={
        current &&
        canHandle &&
        !isResolved(current) && (
          <>
            <Button variant="outline" onClick={() => onAssign(current)}>
              <UserCheckIcon />
              {t("assign.button")}
            </Button>
            <Button onClick={() => onResolve(current)}>
              <GavelIcon />
              {t("resolve.button")}
            </Button>
          </>
        )
      }
    >
      {current && (
        <Body
          report={current}
          canOpenChat={canOpenChat}
          onSanction={
            canSanction ? (action) => onSanction(action, current) : undefined
          }
        />
      )}
    </DetailsDrawer>
  );
}

function Body({
  report,
  canOpenChat,
  onSanction,
}: {
  report: ReportRow;
  canOpenChat: boolean;
  // Without users.sanction: no sanction buttons
  onSanction?: (action: ReportSanction) => void;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Reports.details");
  const tReports = useTranslations("Reports");
  const tUsers = useTranslations("Users");

  const empty = <span className="text-muted-foreground">—</span>;
  const date = (value: string | null) =>
    value ? format.dateTime(new Date(value), DATE_TIME) : empty;

  const { target, target_user: account, countryInfo: country } = report;

  return (
    <>
      <Section title={t("target")}>
        <DrawerDetails>
          <Detail label={target.type_label} className="col-span-2">
            {targetText(report)}{" "}
            {target.id !== null && (
              <span className="text-muted-foreground">#{target.id}</span>
            )}
          </Detail>
          {target.sender_name && (
            <Detail label={t("sender")}>{target.sender_name}</Detail>
          )}
          {report.store?.name && (
            <Detail label={t("store")}>{report.store.name}</Detail>
          )}
        </DrawerDetails>
        {(target.removed || report.listing_removed) && (
          <p className="text-xs text-destructive">{t("listingRemoved")}</p>
        )}
        {canOpenChat && target.chat_thread_id && (
          <div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/conversations?thread=${target.chat_thread_id}`}>
                <MessagesSquareIcon />
                {t("openChat")}
              </Link>
            </Button>
          </div>
        )}
      </Section>

      <Section title={t("report")}>
        {report.text && (
          <p className="text-[13px] leading-relaxed text-pretty whitespace-pre-line text-foreground">
            {report.text}
          </p>
        )}
        <DrawerDetails>
          <Detail label={t("reporter")}>{report.reporter?.name ?? empty}</Detail>
          <Detail label={t("received")}>{date(report.created_at)}</Detail>
          <Detail label={t("country")}>
            <span className="flex items-center gap-1.5">
              {country && (
                <Image
                  src={country.flag}
                  alt=""
                  width={20}
                  height={14}
                  className="h-3.5 w-5 rounded-xs object-cover"
                />
              )}
              {country?.name[locale] ?? report.country ?? empty}
            </span>
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("photos")}>
        {report.photos.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noPhotos")}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {report.photos.map((url, index) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  title={t("openPhoto")}
                  className="relative block aspect-square overflow-hidden rounded-md border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed photo URLs from the API's host */}
                  <img
                    src={url}
                    alt={t("photo", { n: index + 1 })}
                    className="size-full object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t("account")}>
        {account ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] text-foreground">
                {account.name}{" "}
                <span className="text-muted-foreground">#{account.id}</span>
              </span>
              <StatusBadge
                status={account.status}
                label={account.status_label}
              />
              <ConfirmedCount count={account.confirmed_reports} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/users?q=${account.id}`}>
                  <ExternalLinkIcon />
                  {t("openUser")}
                </Link>
              </Button>
              {onSanction &&
                reportSanctionsFor(account).map((action) => {
                  const Icon = USER_ACTION_ICONS[action];
                  return (
                    <Button
                      key={action}
                      variant={action === "warn" ? "outline" : "destructive"}
                      size="sm"
                      onClick={() => onSanction(action)}
                    >
                      <Icon />
                      {tUsers(`${action}.button`)}
                    </Button>
                  );
                })}
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{t("noAccount")}</p>
        )}
      </Section>

      <Section title={t("handling")}>
        <DrawerDetails>
          <Detail label={t("assignedTo")}>
            {report.assigned_to?.name ?? tReports("unassigned")}
          </Detail>
          <Detail label={t("assignedAt")}>{date(report.assigned_at)}</Detail>
          {isResolved(report) && (
            <>
              <Detail label={t("resolvedBy")}>
                {report.resolved_by?.name ?? empty}
              </Detail>
              <Detail label={t("resolvedAt")}>
                {date(report.resolved_at)}
              </Detail>
              <Detail label={t("violation")}>
                {report.violation_label ?? empty}
              </Detail>
              <Detail label={t("sanction")}>
                {report.sanction_label ?? empty}
              </Detail>
              {report.resolution_note && (
                <Detail label={t("note")} className="col-span-2">
                  <span className="whitespace-pre-line">
                    {report.resolution_note}
                  </span>
                </Detail>
              )}
            </>
          )}
        </DrawerDetails>
      </Section>
    </>
  );
}
