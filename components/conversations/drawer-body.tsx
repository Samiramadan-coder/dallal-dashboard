"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { DATE_TIME } from "@/lib/date-formats";
import type {
  ConversationDetail,
  ConversationParticipant,
} from "@/types/conversations";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
  DrawerHint,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { ReportStatusBadge } from "@/components/reports/cells";
import {
  reportSanctionsFor,
  type ReportSanction,
} from "@/components/reports/sanctions";
import { USER_ACTION_ICONS } from "@/components/users/user-action-dialog";
import { senderRole, Message } from "./message";

type Account = { id: number; name: string; status: string; label: string };

export default function DrawerBody({
  detail,
  loadingMore,
  onLoadMore,
  onSanction,
}: {
  detail: ConversationDetail;
  loadingMore: boolean;
  onLoadMore: () => void;
  // Without users.sanction: no sanction buttons
  onSanction?: (
    action: ReportSanction,
    user: { id: number; name: string },
  ) => void;
}) {
  const format = useFormatter();
  const t = useTranslations("Conversations");

  const { subject, deal, reports, messages } = detail;
  const left = messages.meta.total - messages.data.length;
  const reported = new Set(reports.map((report) => report.chat_message_id));

  return (
    <>
      {subject && (
        <Section title={t("details.about")}>
          <DrawerDetails>
            <Detail label={t(`subjects.${subject.type}`)}>
              {subject.title}{" "}
              <span className="text-muted-foreground">#{subject.id}</span>
            </Detail>
            {subject.price && (
              <Detail label={t("details.price")}>
                {subject.price.formatted}
              </Detail>
            )}
          </DrawerDetails>
        </Section>
      )}

      {deal && (
        <Section title={t("details.deal")}>
          <DrawerDetails>
            <Detail label={t("details.dealStatus")}>
              <StatusBadge status={deal.status} label={deal.status_label} />
            </Detail>
            <Detail label={t("details.dealAmount")}>
              {(deal.final_amount ?? deal.offer_amount)?.formatted ?? "—"}
            </Detail>
          </DrawerDetails>
        </Section>
      )}

      <Section title={t("details.participants")}>
        <ul className="flex flex-col gap-2">
          {detail.participants.map((participant) => (
            <Participant
              key={participant.role}
              participant={participant}
              onSanction={onSanction}
            />
          ))}
        </ul>
      </Section>

      {reports.length > 0 && (
        <Section title={t("details.reports")}>
          <ul className="flex flex-col gap-2">
            {reports.map((report) => (
              <li
                key={report.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[13px] text-foreground">
                    {report.reason_label}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    #{report.id} ·{" "}
                    {format.dateTime(new Date(report.created_at), DATE_TIME)}
                  </span>
                </span>
                <ReportStatusBadge report={report} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={t("details.messages")}>
        <DrawerHint>{t("details.readOnly")}</DrawerHint>
        {messages.data.length === 0 ? (
          <DrawerHint>{t("details.noMessages")}</DrawerHint>
        ) : (
          <ol className="flex flex-col gap-3">
            {messages.data.map((message) => (
              <Message
                key={message.id}
                message={message}
                role={senderRole(message, detail.participants)}
                reported={reported.has(message.id)}
              />
            ))}
          </ol>
        )}
        {left > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-center"
            disabled={loadingMore}
            onClick={onLoadMore}
          >
            {loadingMore && <Spinner aria-hidden />}
            {t("details.loadMore", { count: left })}
          </Button>
        )}
      </Section>
    </>
  );
}

// A person answers for themselves; a store, through whoever wrote from it
function Participant({
  participant,
  onSanction,
}: {
  participant: ConversationParticipant;
  onSanction?: (
    action: ReportSanction,
    user: { id: number; name: string },
  ) => void;
}) {
  const t = useTranslations("Conversations");
  const tUsers = useTranslations("Users");

  const accounts: Account[] =
    participant.type === "person"
      ? [
          {
            id: participant.id,
            name: participant.name,
            status: participant.status,
            label: participant.status_label,
          },
        ]
      : (participant.members ?? []).map((member) => ({
          id: member.user_id,
          name: member.name ?? `#${member.user_id}`,
          status: member.status,
          label: member.status_label,
        }));

  return (
    <li className="flex flex-col gap-2.5 rounded-lg border border-border px-3 py-2.5">
      <span className="text-[11px] text-muted-foreground">
        {participant.role_label} · {t(`types.${participant.type}`)}
      </span>

      {participant.type === "store" && (
        <span className="text-[13px] font-medium text-foreground">
          {participant.name}{" "}
          <span className="text-muted-foreground">#{participant.id}</span>
        </span>
      )}
      {participant.type === "store" && accounts.length === 0 && (
        <DrawerHint>{t("details.noMembers")}</DrawerHint>
      )}

      {accounts.map((account) => (
        <div key={account.id} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] text-foreground">
              {account.name}{" "}
              <span className="text-muted-foreground">#{account.id}</span>
            </span>
            <StatusBadge status={account.status} label={account.label} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/users?q=${account.id}`}>
                <ExternalLinkIcon />
                {t("details.openUser")}
              </Link>
            </Button>
            {onSanction &&
              reportSanctionsFor(account).map((action) => {
                const Icon = USER_ACTION_ICONS[action];
                return (
                  <Button
                    key={action}
                    type="button"
                    variant={action === "warn" ? "outline" : "destructive"}
                    size="sm"
                    onClick={() => onSanction(action, account)}
                  >
                    <Icon />
                    {tUsers(`${action}.button`)}
                  </Button>
                );
              })}
          </div>
        </div>
      ))}
    </li>
  );
}
