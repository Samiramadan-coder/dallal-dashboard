"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  CircleCheckIcon,
  ExternalLinkIcon,
  LockIcon,
  MessageSquareIcon,
  SendIcon,
  UserCheckIcon,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import {
  addTicketNote,
  getSupportTicket,
  replyToTicket,
} from "@/lib/actions/support";
import type { Locale } from "@/types/shared";
import type {
  SupportMessage,
  SupportTicket,
  SupportTicketDetail,
  SupportTicketRow,
} from "@/types/support";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import DetailsDrawer, {
  DrawerDetail as Detail,
  DrawerDetails,
  DrawerSection as Section,
} from "@/components/reusable/details-drawer";
import { isClosed, PriorityBadge, ReplyDue, TicketStatusBadge } from "./cells";

type State =
  | { status: "loading" }
  | { status: "ready"; detail: SupportTicketDetail }
  | { status: "error" };

const DATE_TIME = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
} as const;

// The API's limit is not in Apidog yet; a generous one keeps a paste from
// running away
const REPLY_MAX = 5000;

// Loaded on open (GET /support/tickets/{id}); the row fills the header
// meanwhile. Reply, Assign and Close until it's closed
export default function SupportDetailsDrawer({
  item,
  version,
  open,
  onOpenChange,
  canReply,
  canLiftSanction = false,
  onAssign,
  onClose,
  onReplied,
}: {
  item: SupportTicketRow;
  // A change reloads the ticket
  version: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // support.reply
  canReply: boolean;
  // users.sanction: may lift the sanction an appeal contests
  canLiftSanction?: boolean;
  onAssign: (ticket: SupportTicket) => void;
  onClose: (ticket: SupportTicket) => void;
  // After a reply went out: the table and this drawer reload
  onReplied: () => void;
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  // Bumped by "Try again"
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getSupportTicket(item.id).then((result) => {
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

  const current: SupportTicketRow | undefined =
    state.status === "ready" ? { ...item, ...state.detail } : undefined;
  const shown = current ?? item;

  return (
    <DetailsDrawer
      size="lg"
      trigger={null}
      open={open}
      onOpenChange={onOpenChange}
      title={shown.subject}
      description={
        <span>
          <span className="font-mono">{shown.reference}</span> ·{" "}
          {shown.category_label}
        </span>
      }
      headerActions={
        <>
          <PriorityBadge ticket={shown} />
          <TicketStatusBadge ticket={shown} />
        </>
      }
      status={state.status}
      onRetry={() => {
        setState({ status: "loading" });
        setAttempt((n) => n + 1);
      }}
      footer={
        current &&
        canReply &&
        !isClosed(current) && (
          <ReplyForm
            ticket={current}
            canLiftSanction={canLiftSanction}
            onAssign={() => onAssign(current)}
            onClose={() => onClose(current)}
            onReplied={onReplied}
          />
        )
      }
    >
      {state.status === "ready" && current && (
        <Body ticket={current} messages={state.detail.messages} />
      )}
    </DetailsDrawer>
  );
}

function Body({
  ticket,
  messages,
}: {
  ticket: SupportTicketRow;
  messages: SupportMessage[];
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Support.details");
  const tSupport = useTranslations("Support");

  const empty = <span className="text-muted-foreground">—</span>;
  const date = (value: string | null) =>
    value ? format.dateTime(new Date(value), DATE_TIME) : empty;

  const { user, store, countryInfo: country } = ticket;

  const sanction = ticket.sanction;

  return (
    <>
      {sanction && (
        <Section title={t("sanction.title")}>
          <div
            className={cn(
              "flex flex-col gap-1 rounded-lg px-3 py-2 text-[13px] leading-relaxed text-pretty text-foreground",
              sanction.in_force ? "bg-destructive/10" : "bg-muted",
            )}
          >
            <span className="flex flex-wrap items-center gap-x-2 font-semibold">
              {sanction.status_label}
              <span className="text-[11px] font-medium text-muted-foreground">
                {sanction.in_force
                  ? t("sanction.inForce")
                  : t("sanction.lifted")}
              </span>
            </span>
            {sanction.reason && <span>{sanction.reason}</span>}
            <span className="text-[12px] text-muted-foreground">
              {[
                sanction.decided_at &&
                  t("sanction.decided", {
                    date: format.dateTime(
                      new Date(sanction.decided_at),
                      DATE_TIME,
                    ),
                  }),
                sanction.until &&
                  t("sanction.until", {
                    date: format.dateTime(new Date(sanction.until), DATE_TIME),
                  }),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          {sanction.report_id && (
            <div>
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`/reports?status=all${ticket.user ? `&user=${ticket.user.id}` : ""}`}
                >
                  <ExternalLinkIcon />
                  {t("sanction.openReport", { id: sanction.report_id })}
                </Link>
              </Button>
            </div>
          )}
        </Section>
      )}

      <Section title={t("conversation")}>
        <ol className="flex flex-col gap-3">
          {messages.map((message) => (
            <Message key={message.id} message={message} />
          ))}
        </ol>
      </Section>

      <Section title={t("user")}>
        {user ? (
          <>
            <DrawerDetails>
              <Detail label={t("name")}>{user.name}</Detail>
              <Detail label={t("email")}>
                <span dir="ltr" className="break-all">
                  {user.email}
                </span>
              </Detail>
              {store && <Detail label={t("store")}>{store.name}</Detail>}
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
                  {country?.name[locale] ?? ticket.country ?? empty}
                </span>
              </Detail>
            </DrawerDetails>
            <div>
              <Button asChild variant="outline" size="sm">
                <Link href={`/users?q=${user.id}`}>
                  <ExternalLinkIcon />
                  {t("openUser")}
                </Link>
              </Button>
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">{t("noUser")}</p>
        )}
      </Section>

      <Section title={t("handling")}>
        <DrawerDetails>
          <Detail label={t("assignedTo")}>
            {ticket.assigned_to?.name ?? tSupport("unassigned")}
          </Detail>
          <Detail label={t("replyDue")}>
            {isClosed(ticket) ? empty : <ReplyDue ticket={ticket} />}
          </Detail>
          <Detail label={t("opened")}>{date(ticket.created_at)}</Detail>
          <Detail label={t("firstReply")}>
            {date(ticket.first_replied_at)}
          </Detail>
          <Detail label={t("lastMessage")}>
            {date(ticket.last_message_at)}
          </Detail>
          {isClosed(ticket) && (
            <Detail label={t("closedAt")}>{date(ticket.closed_at)}</Detail>
          )}
          {ticket.related_id && (
            <Detail label={t("related")}>
              <span className="font-mono">#{ticket.related_id}</span>
            </Detail>
          )}
        </DrawerDetails>
      </Section>
    </>
  );
}

// The user's messages sit at the start, the team's at the end. An internal
// note is the team's too, framed so it can't pass for a reply
function Message({ message }: { message: SupportMessage }) {
  const format = useFormatter();
  const t = useTranslations("Support.details");
  const fromSupport = message.from === "support";
  const internal = message.internal === true;

  return (
    <li
      className={cn(
        "flex max-w-[85%] flex-col gap-1",
        fromSupport ? "items-end self-end" : "items-start self-start",
      )}
    >
      {internal && (
        <span className="flex items-center gap-1 text-[11px] font-semibold text-primary">
          <LockIcon aria-hidden className="size-3" />
          {t("internalNote")}
        </span>
      )}
      <p
        className={cn(
          "rounded-xl px-3 py-2 text-[13px] leading-relaxed text-pretty whitespace-pre-line text-foreground",
          internal
            ? "border border-dashed border-primary/50 bg-card"
            : fromSupport
              ? "bg-primary/10"
              : "bg-muted",
        )}
      >
        {message.body}
      </p>
      <span className="text-[11px] text-muted-foreground">
        {fromSupport ? (message.author ?? t("support")) : t("userMessage")} ·{" "}
        {format.dateTime(new Date(message.created_at), DATE_TIME)}
      </span>
    </li>
  );
}

type Mode = "reply" | "note";

// Pinned under the thread: the answer, with the option to close with it, or
// a note only the team sees
function ReplyForm({
  ticket,
  canLiftSanction,
  onAssign,
  onClose,
  onReplied,
}: {
  ticket: SupportTicketRow;
  canLiftSanction: boolean;
  onAssign: () => void;
  onClose: () => void;
  onReplied: () => void;
}) {
  const t = useTranslations("Support.reply");
  const tCommon = useTranslations("Common");
  const id = useId();
  const [mode, setMode] = useState<Mode>("reply");
  const [body, setBody] = useState("");
  const [close, setClose] = useState(false);
  const [lift, setLift] = useState(false);
  // An appeal whose sanction still holds: the reply may lift it
  const canLift =
    canLiftSanction &&
    ticket.category === "appeal" &&
    ticket.sanction?.in_force === true;
  const [sending, setSending] = useState(false);

  const text = body.trim();
  const note = mode === "note";

  async function send() {
    if (!text || sending) return;

    setSending(true);
    const result = note
      ? await addTicketNote(ticket.id, text)
      : await replyToTicket(ticket.id, text, close, canLift && lift);
    setSending(false);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return;
    }
    toast.success(
      result.data.message || (note ? t("noteSuccess") : t("success")),
    );
    // The form stays on screen for the next message
    setBody("");
    setClose(false);
    setLift(false);
    onReplied();
  }

  const modes = [
    { value: "reply", label: t("modeReply"), icon: MessageSquareIcon },
    { value: "note", label: t("modeNote"), icon: LockIcon },
  ] as const;

  return (
    <div className="flex w-full flex-col gap-2">
      {/* The draft carries over between the two, so a reply started in the
          wrong mode isn't lost */}
      <div role="group" aria-label={t("mode")} className="flex gap-1">
        {modes.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors [&_svg]:size-3.5",
              mode === value
                ? value === "note"
                  ? "bg-primary/15 text-primary"
                  : "bg-secondary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <Textarea
        aria-label={note ? t("noteLabel") : t("label")}
        placeholder={note ? t("notePlaceholder") : t("placeholder")}
        value={body}
        maxLength={REPLY_MAX}
        rows={3}
        disabled={sending}
        onChange={(event) => setBody(event.target.value)}
        className={cn(
          "max-h-40 min-h-20 bg-card text-[13px]",
          note && "border-dashed border-primary/50",
        )}
      />
      <p className="text-[11px] text-muted-foreground">
        {note ? t("noteHint") : t("hint")}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {note ? (
          // Keeps the buttons on the end side
          <span />
        ) : (
          <label
            htmlFor={id}
            className="flex cursor-pointer items-center gap-2 text-xs text-foreground"
          >
            <Checkbox
              id={id}
              checked={close}
              onCheckedChange={(checked) => setClose(checked === true)}
            />
            {t("closeAfter")}
          </label>
        )}
        {!note && canLift && (
          <label
            htmlFor={`${id}-lift`}
            className="flex cursor-pointer items-center gap-2 text-xs font-medium text-destructive"
          >
            <Checkbox
              id={`${id}-lift`}
              checked={lift}
              onCheckedChange={(checked) => setLift(checked === true)}
            />
            {t("liftSanction", { status: ticket.sanction?.status_label ?? "" })}
          </label>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onAssign}>
            <UserCheckIcon />
            {t("assign")}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            <CircleCheckIcon />
            {t("close")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!text || sending}
            onClick={() => void send()}
          >
            {sending ? (
              <Spinner />
            ) : note ? (
              <LockIcon />
            ) : (
              <SendIcon className="rtl:-scale-x-100" />
            )}
            {note ? t("addNote") : t("send")}
          </Button>
        </div>
      </div>
    </div>
  );
}
