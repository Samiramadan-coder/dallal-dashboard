"use client";

import { CircleCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { closeTicket } from "@/lib/actions/support";
import type { SupportTicket } from "@/types/support";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { useResultToast } from "@/components/reusable/use-result-toast";

// Closes a ticket without a reply. A reply can close it too (the drawer's
// "Close after replying"), so this is for the ones that need no answer
export default function CloseTicketDialog({
  ticket,
  onOpenChange,
  onDone,
}: {
  // undefined: closed
  ticket: SupportTicket | undefined;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations("Support.close");
  const showResult = useResultToast();

  // Returns false on failure, so the dialog stays open to retry
  async function confirm() {
    if (!ticket) return false;

    const result = await closeTicket(ticket.id);
    if (!showResult(result, t("success"))) return false;
    onDone?.();
  }

  return (
    <ConfirmDialog
      open={ticket !== undefined}
      onOpenChange={onOpenChange}
      icon={CircleCheckIcon}
      title={t("title")}
      description={t("description")}
      confirmLabel={t("button")}
      requireReason={false}
      onConfirm={confirm}
    />
  );
}
