"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type {
  SupportPriority,
  SupportStatus,
  SupportTicket,
} from "@/types/support";
import StatusBadge from "@/components/reusable/status-badge";
import Dash from "@/components/reusable/dash";

// Each ticket status borrows the tone of a shared one: waiting for us (gold),
// answered (green) and closed (muted)
const TONE: Record<SupportStatus, string> = {
  open: "pending",
  answered: "approved",
  closed: "closed",
};

export function TicketStatusBadge({
  ticket,
}: {
  ticket: Pick<SupportTicket, "status" | "status_label">;
}) {
  return (
    <StatusBadge status={TONE[ticket.status]} label={ticket.status_label} />
  );
}

const PRIORITY_CLASSES: Record<SupportPriority, string> = {
  vip: "bg-primary text-primary-foreground",
  high: "bg-primary/15 text-primary",
  appeal: "bg-destructive/10 text-destructive",
  normal: "bg-muted text-muted-foreground",
};

// Diamond VIP and Gold stores stand out; the label is the API's own
export function PriorityBadge({
  ticket,
}: {
  ticket: Pick<SupportTicket, "priority" | "priority_label">;
}) {
  return (
    <span
      data-priority={ticket.priority}
      className={cn(
        "inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium",
        PRIORITY_CLASSES[ticket.priority] ?? PRIORITY_CLASSES.normal,
      )}
    >
      {ticket.priority_label}
    </span>
  );
}

export const isClosed = (ticket: Pick<SupportTicket, "status">) =>
  ticket.status === "closed";

// When the reply is due, as time left or time late: "in 5 hours" /
// "3 hours ago". Red once overdue. Nothing once answered or closed
export function ReplyDue({
  ticket,
}: {
  ticket: Pick<SupportTicket, "reply_due_at" | "overdue">;
}) {
  const format = useFormatter();
  // Ticks every minute, so the queue ages while the page is open
  const now = useNow({ updateInterval: 60_000 });
  const t = useTranslations("Support");

  if (!ticket.reply_due_at) {
    return <Dash />;
  }

  const due = new Date(ticket.reply_due_at);
  const overdue = ticket.overdue || due.getTime() < now.getTime();

  return (
    <span
      title={format.dateTime(due, { dateStyle: "medium", timeStyle: "short" })}
      className={cn(
        "flex flex-col gap-0.5 tabular-nums",
        overdue && "font-semibold text-destructive",
      )}
    >
      {format.relativeTime(due, now)}
      {overdue && (
        <span className="text-[11px] font-medium">{t("overdue")}</span>
      )}
    </span>
  );
}
