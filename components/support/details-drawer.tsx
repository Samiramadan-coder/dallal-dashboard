"use client";

import { getSupportTicket } from "@/lib/actions/support";
import type { SupportTicket, SupportTicketRow } from "@/types/support";
import DetailsDrawer from "@/components/reusable/details-drawer";
import { useDetail } from "@/components/reusable/use-detail";
import { isClosed, PriorityBadge, TicketStatusBadge } from "./cells";
import DrawerBody from "./drawer-body";
import { ReplyForm } from "./reply-form";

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
  const { status, detail, retry } = useDetail(getSupportTicket, [item.id], {
    version,
  });

  const current: SupportTicketRow | undefined = detail
    ? { ...item, ...detail }
    : undefined;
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
      status={status}
      onRetry={retry}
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
      {detail && current && (
        <DrawerBody ticket={current} messages={detail.messages} />
      )}
    </DetailsDrawer>
  );
}
