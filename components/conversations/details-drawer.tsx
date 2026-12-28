"use client";

import { useEffect, useState } from "react";
import { ExternalLinkIcon, MapPinIcon, TriangleAlertIcon } from "lucide-react";
import { toast } from "sonner";
import { useFormatter, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { getConversation } from "@/lib/actions/conversations";
import type {
  ConversationDetail,
  ConversationMessage,
  ConversationParticipant,
} from "@/types/conversations";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import StatusBadge from "@/components/reusable/status-badge";
import { ReportStatusBadge } from "@/components/reports/cells";
import {
  reportSanctionsFor,
  type ReportSanction,
} from "@/components/reports/sanctions";
import UserActionDialog, {
  USER_ACTION_ICONS,
} from "@/components/users/user-action-dialog";

type State =
  | { status: "loading" }
  | { status: "ready"; detail: ConversationDetail }
  | { status: "error" };

type Account = { id: number; name: string; status: string; label: string };

const DATE_TIME = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
} as const;

// The chat, read only (GET /conversations/{id}). Loaded on open, and every
// load is written to the audit log
export default function ConversationDrawer({
  id,
  open,
  onOpenChange,
  canSanction,
}: {
  id: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // users.sanction
  canSanction: boolean;
}) {
  const t = useTranslations("Conversations");
  const tCommon = useTranslations("Common");
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again" and after a sanction
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sanctioning, setSanctioning] = useState<{
    action: ReportSanction;
    user: { id: number; name: string };
  }>();

  useEffect(() => {
    // Closed, it only animates out: reading it again would be audited
    if (!open) return;
    let cancelled = false;

    getConversation(id).then((result) => {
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
  }, [id, open, attempt]);

  const detail = state.status === "ready" ? state.detail : undefined;

  // The next page of messages goes under the ones on screen
  async function loadMore(current: ConversationDetail) {
    setLoadingMore(true);
    const result = await getConversation(
      id,
      current.messages.meta.current_page + 1,
    );
    setLoadingMore(false);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }
    setState({
      status: "ready",
      detail: {
        ...result.data,
        messages: {
          data: [...current.messages.data, ...result.data.messages.data],
          meta: result.data.messages.meta,
        },
      },
    });
  }

  return (
    <>
      <DetailsDrawer
        size="lg"
        trigger={null}
        open={open}
        onOpenChange={onOpenChange}
        title={detail?.subject?.title ?? t("details.title")}
        description={<span className="font-mono">#{id}</span>}
        status={state.status}
        onRetry={() => {
          setState({ status: "loading" });
          setAttempt((n) => n + 1);
        }}
      >
        {detail && (
          <Body
            detail={detail}
            loadingMore={loadingMore}
            onLoadMore={() => void loadMore(detail)}
            onSanction={
              canSanction
                ? (action, user) => setSanctioning({ action, user })
                : undefined
            }
          />
        )}
      </DetailsDrawer>

      {canSanction && (
        <UserActionDialog
          action={sanctioning?.action}
          user={sanctioning?.user}
          onOpenChange={(next) => !next && setSanctioning(undefined)}
          onDone={() => setAttempt((n) => n + 1)}
        />
      )}
    </>
  );
}

function Body({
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
        <p className="text-xs text-muted-foreground">{t("details.readOnly")}</p>
        {messages.data.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {t("details.noMessages")}
          </p>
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
        <p className="text-xs text-muted-foreground">
          {t("details.noMembers")}
        </p>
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

// Which side wrote it; undefined for the system's own messages
function senderRole(
  { sender }: ConversationMessage,
  participants: ConversationParticipant[],
): ConversationParticipant["role"] | undefined {
  return participants.find((participant) =>
    sender.type === "person"
      ? participant.type === "person" && participant.id === sender.user_id
      : participant.type === sender.type,
  )?.role;
}

// The buyer's messages at the start, the seller's at the end, the system's
// in the middle
function Message({
  message,
  role,
  reported,
}: {
  message: ConversationMessage;
  role: ConversationParticipant["role"] | undefined;
  reported: boolean;
}) {
  const format = useFormatter();
  const t = useTranslations("Conversations");
  const time = format.dateTime(new Date(message.created_at), DATE_TIME);

  if (message.sender.type === "system") {
    return (
      <li className="flex flex-col items-center gap-0.5 px-6 text-center text-[11px] text-pretty text-muted-foreground">
        <span dir="auto">{message.body}</span>
        <time dateTime={message.created_at}>{time}</time>
      </li>
    );
  }

  const { location } = message;
  const flagged = message.flags.length > 0 || reported;

  return (
    <li
      className={cn(
        "flex max-w-[85%] flex-col gap-1",
        role === "seller" ? "items-end self-end" : "items-start self-start",
      )}
    >
      <span className="text-[11px] text-muted-foreground">
        {[message.sender.name, role && t(`table.${role}`)]
          .filter(Boolean)
          .join(" · ")}
      </span>
      <div
        className={cn(
          "flex flex-col gap-2 rounded-lg border px-3 py-2 text-[13px] leading-relaxed text-foreground",
          role === "seller" ? "bg-secondary/10" : "bg-muted",
          flagged ? "border-destructive" : "border-transparent",
          message.type === "offer" && "font-semibold",
        )}
      >
        {message.body && (
          <p dir="auto" className="wrap-anywhere whitespace-pre-line">
            {message.body}
          </p>
        )}
        {message.photos.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {message.photos.map((url, index) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  title={t("details.openPhoto")}
                  className="block size-24 overflow-hidden rounded-md border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed photo URLs from the API's host */}
                  <img
                    src={url}
                    alt={t("details.photo", { n: index + 1 })}
                    className="size-full object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
        {location && (
          <a
            href={`https://www.google.com/maps?q=${location.lat},${location.lng}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 underline underline-offset-2"
          >
            <MapPinIcon aria-hidden className="size-3.5 shrink-0" />
            {location.label || t("details.location")}
          </a>
        )}
      </div>
      {flagged && (
        <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-destructive">
          <TriangleAlertIcon aria-hidden className="size-3" />
          {[
            ...message.flags.map((flag) => flag.label),
            ...(reported ? [t("details.reported")] : []),
          ].join(" · ")}
        </span>
      )}
      <time
        dateTime={message.created_at}
        className="text-[11px] text-muted-foreground"
      >
        {time}
      </time>
    </li>
  );
}
