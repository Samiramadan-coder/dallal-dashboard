"use client";

import {
  ExternalLinkIcon,
  GavelIcon,
  MessagesSquareIcon,
  UserCheckIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { getReport } from "@/lib/actions/reports";
import type { Report, ReportRow } from "@/types/reports";
import type { Locale } from "@/types/shared";
import CountryFlag from "@/components/reusable/country-flag";
import { Button } from "@/components/ui/button";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerHint,
  DrawerPhotos,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { USER_ACTION_ICONS } from "@/components/users/user-action-dialog";
import Dash from "@/components/reusable/dash";
import { useDetail } from "@/components/reusable/use-detail";
import DateText from "@/components/reusable/date-text";
import { reportSanctionsFor, type ReportSanction } from "./sanctions";
import {
  ConfirmedCount,
  isResolved,
  ReportStatusBadge,
  targetText,
} from "./cells";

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
  const { status, detail, retry } = useDetail(getReport, [item.id], {
    version,
  });

  const current: ReportRow | undefined = detail
    ? { ...item, ...detail }
    : undefined;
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
      status={status}
      onRetry={retry}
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
  const t = useTranslations("Reports.details");
  const tReports = useTranslations("Reports");
  const tUsers = useTranslations("Users");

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
          <Detail label={t("reporter")}>
            {report.reporter?.name ?? <Dash />}
          </Detail>
          <Detail label={t("received")}>
            <DateText value={report.created_at} />
          </Detail>
          <Detail label={t("country")}>
            <span className="flex items-center gap-1.5">
              {country && <CountryFlag src={country.flag} />}
              {country?.name[locale] ?? report.country ?? <Dash />}
            </span>
          </Detail>
        </DrawerDetails>
      </Section>

      <Section title={t("photos")}>
        {report.photos.length === 0 ? (
          <DrawerHint>{t("noPhotos")}</DrawerHint>
        ) : (
          <DrawerPhotos
            photos={report.photos.map((url) => ({ key: url, url }))}
            openLabel={t("openPhoto")}
            alt={(n) => t("photo", { n })}
          />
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
          <DrawerHint>{t("noAccount")}</DrawerHint>
        )}
      </Section>

      <Section title={t("handling")}>
        <DrawerDetails>
          <Detail label={t("assignedTo")}>
            {report.assigned_to?.name ?? tReports("unassigned")}
          </Detail>
          <Detail label={t("assignedAt")}>
            <DateText value={report.assigned_at} />
          </Detail>
          {isResolved(report) && (
            <>
              <Detail label={t("resolvedBy")}>
                {report.resolved_by?.name ?? <Dash />}
              </Detail>
              <Detail label={t("resolvedAt")}>
                <DateText value={report.resolved_at} />
              </Detail>
              <Detail label={t("violation")}>
                {report.violation_label ?? <Dash />}
              </Detail>
              <Detail label={t("sanction")}>
                {report.sanction_label ?? <Dash />}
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
