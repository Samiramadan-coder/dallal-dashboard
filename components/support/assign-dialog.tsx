"use client";

import { useState } from "react";
import { toast } from "sonner";
import { UserCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { assignTicket } from "@/lib/actions/support";
import type { AuditLogAdminOption } from "@/types/audit-log";
import type { SupportTicket } from "@/types/support";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

// The API takes the signed-in admin when none is named
const ME = "me";

// Hands a ticket to an admin, the signed-in one unless another is picked
export default function AssignTicketDialog({
  ticket,
  adminId,
  assignees,
  onOpenChange,
  onDone,
}: {
  // undefined: closed
  ticket: SupportTicket | undefined;
  adminId: number;
  // Empty when the admin can't list admins: "me" only
  assignees: AuditLogAdminOption[];
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations("Support.assign");
  const tCommon = useTranslations("Common");
  const [assignee, setAssignee] = useState(ME);

  const others = assignees.filter((admin) => admin.id !== adminId);
  const selected = others.find((admin) => String(admin.id) === assignee);

  function changeOpen(open: boolean) {
    if (!open) setAssignee(ME);
    onOpenChange(open);
  }

  // Returns false on failure, so the dialog stays open to retry
  async function confirm() {
    if (!ticket) return false;

    const result = await assignTicket(ticket.id, selected?.id);
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("success"));
    onDone?.();
  }

  return (
    <ConfirmDialog
      open={ticket !== undefined}
      onOpenChange={changeOpen}
      icon={UserCheckIcon}
      title={t("title")}
      description={t("description")}
      confirmLabel={t("button")}
      requireReason={false}
      onConfirm={confirm}
    >
      {others.length > 0 && (
        <Select value={assignee} onValueChange={setAssignee}>
          <SelectTrigger aria-label={t("admin")} className="w-full bg-card">
            <SelectValue>{selected?.name ?? t("me")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ME}>{t("me")}</SelectItem>
            {others.map((admin) => (
              <SelectItem key={admin.id} value={String(admin.id)}>
                {admin.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </ConfirmDialog>
  );
}
